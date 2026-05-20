-- ============================================================================
-- FILE: 03_AI_ORCHESTRATOR.sql (V3 Final)
-- PURPOSE: Distributed Pipeline, Self-Healing Sync, Quotas, and Jobs
-- ============================================================================

-- ── 1. ENUMS ───────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE job_status AS ENUM ('pending', 'running', 'completed', 'failed');
  CREATE TYPE error_type AS ENUM ('QUOTA', 'TIMEOUT', 'INVALID_KEY', 'NETWORK', 'EMPTY_RESPONSE', 'LOW_QUALITY', 'PROVIDER_DOWN', 'UNKNOWN');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ── 2. SYSTEM STATE, RATE LIMITS & HEALTH ──────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_rate_limit (id INT PRIMARY KEY DEFAULT 1, last_request TIMESTAMPTZ DEFAULT NOW(), CONSTRAINT single_row_limit CHECK (id = 1));
INSERT INTO public.ai_rate_limit (id) VALUES (1) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.system_state (key TEXT PRIMARY KEY, value TEXT);
INSERT INTO public.system_state (key, value) VALUES ('ai_enabled', 'true'), ('daily_request_limit', '200') ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.worker_health (id TEXT PRIMARY KEY, last_seen TIMESTAMPTZ DEFAULT NOW(), last_job_at TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS public.usage_counter (day DATE PRIMARY KEY, request_count INT DEFAULT 0);
CREATE TABLE IF NOT EXISTS public.metrics_snapshots (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), snapshot_data JSONB, created_at TIMESTAMPTZ DEFAULT NOW());

CREATE TABLE IF NOT EXISTS public.admin_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  course_id UUID, unit_id UUID, metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 3. AI CACHE & AUTHOR APPS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_cache (
  hash TEXT PRIMARY KEY, provider TEXT, response TEXT, confidence_score FLOAT DEFAULT 1.0, created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.author_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL, reason TEXT NOT NULL, status TEXT DEFAULT 'pending', created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 4. GENERATION JOBS (THE ENGINE) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.generation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.units(id) ON DELETE CASCADE,
  status job_status DEFAULT 'pending',
  priority INT DEFAULT 0,
  cancelled BOOLEAN DEFAULT false,
  attempts INT DEFAULT 0,
  attempt_number INT DEFAULT 1,
  last_error TEXT, last_error_type error_type, error_details TEXT,
  provider TEXT, request_id UUID,
  started_at TIMESTAMPTZ, completed_at TIMESTAMPTZ, duration_ms INT, trace_log JSONB DEFAULT '[]',
  next_retry_at TIMESTAMPTZ DEFAULT NOW(), created_at TIMESTAMPTZ DEFAULT NOW(), updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON public.generation_jobs(status);
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_job ON public.generation_jobs (unit_id) WHERE status IN ('pending', 'running');

CREATE OR REPLACE FUNCTION public.update_timestamp() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS update_jobs_timestamp ON public.generation_jobs;
CREATE TRIGGER update_jobs_timestamp BEFORE UPDATE ON public.generation_jobs FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

-- ── 5. ATOMIC ORCHESTRATION FUNCTIONS ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.claim_next_job() RETURNS SETOF public.generation_jobs AS $$
BEGIN
  RETURN QUERY UPDATE public.generation_jobs SET status = 'running', started_at = NOW(), updated_at = NOW()
  WHERE id = (
    SELECT id FROM public.generation_jobs WHERE status = 'pending' AND cancelled = false AND next_retry_at <= NOW()
    ORDER BY (priority + EXTRACT(EPOCH FROM (NOW() - created_at)) / 3600) DESC, created_at ASC LIMIT 1 FOR UPDATE SKIP LOCKED
  ) RETURNING *;
END; $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.claim_ai_slot(min_gap_ms INT) RETURNS JSON AS $$
DECLARE last_req TIMESTAMPTZ; now_req TIMESTAMPTZ := NOW(); diff_ms INT;
BEGIN
  SELECT last_request INTO last_req FROM public.ai_rate_limit WHERE id = 1 FOR UPDATE;
  diff_ms := EXTRACT(EPOCH FROM (now_req - last_req)) * 1000;
  IF diff_ms >= min_gap_ms THEN
    UPDATE public.ai_rate_limit SET last_request = now_req WHERE id = 1; RETURN json_build_object('success', true, 'wait_ms', 0);
  ELSE RETURN json_build_object('success', false, 'wait_ms', min_gap_ms - diff_ms); END IF;
END; $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.save_unit_content(p_unit_id UUID, p_job_id UUID, p_content TEXT, p_quiz JSONB, p_minutes INT, p_duration_ms INT) RETURNS VOID AS $$
BEGIN
  UPDATE public.units SET content_markdown_prev = content_markdown, content_markdown = p_content, quiz_json = p_quiz, estimated_minutes = p_minutes, status = 'generated' WHERE id = p_unit_id;
  UPDATE public.generation_jobs SET status = 'completed', completed_at = NOW(), duration_ms = p_duration_ms WHERE id = p_job_id;
END; $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.increment_usage(p_limit INT) RETURNS JSON AS $$
DECLARE v_today DATE := CURRENT_DATE; v_count INT;
BEGIN
  INSERT INTO public.usage_counter (day, request_count) VALUES (v_today, 1) ON CONFLICT (day) DO UPDATE SET request_count = usage_counter.request_count + 1 WHERE usage_counter.request_count < p_limit RETURNING request_count INTO v_count;
  IF FOUND THEN RETURN json_build_object('success', true, 'count', v_count); ELSE RETURN json_build_object('success', false, 'message', 'DAILY_LIMIT_EXCEEDED'); END IF;
END; $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.reconcile_course_states() RETURNS TABLE(course_id UUID, old_status TEXT, new_status TEXT) AS $$
BEGIN
  INSERT INTO public.admin_actions (user_id, action, metadata, created_at) SELECT NULL, 'reconcile_course_states', json_build_object('course_id', c.id, 'old_status', c.generation_status), NOW() FROM public.courses c WHERE c.generation_status IN ('processing', 'partial');
  RETURN QUERY WITH course_stats AS (
    SELECT c.id, c.generation_status as prev_status, COUNT(u.id) as total_units, COUNT(u.id) FILTER (WHERE u.content_markdown IS NOT NULL) as generated_units FROM public.courses c LEFT JOIN public.units u ON u.course_id = c.id WHERE c.generation_status IN ('processing', 'partial', 'ready_for_review') GROUP BY c.id
  ) UPDATE public.courses SET generation_status = CASE WHEN s.generated_units = s.total_units THEN 'ready_for_review'::text WHEN s.generated_units > 0 THEN 'partial'::text ELSE 'processing'::text END, last_reconciled_at = NOW() FROM course_stats s WHERE courses.id = s.id AND courses.generation_status != CASE WHEN s.generated_units = s.total_units THEN 'ready_for_review'::text WHEN s.generated_units > 0 THEN 'partial'::text ELSE 'processing'::text END RETURNING s.id, s.prev_status, courses.generation_status;
END; $$ LANGUAGE plpgsql;

NOTIFY pgrst, 'reload schema';