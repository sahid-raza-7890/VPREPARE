-- ============================================================================
-- FILE: 02_CONTENT_AND_ANALYTICS.sql (V3 Final)
-- PURPOSE: Slicer Curriculum, Analytics, and Spaced Repetition
-- ============================================================================

-- ── 1. COURSES ─────────────────────────────────────────────────────────────
-- Safety: Drop existing constraints if they exist from older schema versions
ALTER TABLE IF EXISTS public.courses DROP CONSTRAINT IF EXISTS courses_difficulty_check;
ALTER TABLE IF EXISTS public.courses DROP CONSTRAINT IF EXISTS courses_status_check;
ALTER TABLE IF EXISTS public.courses DROP CONSTRAINT IF EXISTS courses_generation_status_check;

CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subject text NOT NULL DEFAULT 'General',
  difficulty text DEFAULT 'Beginner' CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'ready_for_review', 'published')),
  generation_status TEXT DEFAULT 'draft' CHECK (generation_status IN ('draft', 'processing', 'partial', 'ready_for_review', 'failed')),
  last_reconciled_at TIMESTAMPTZ,
  source_material TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- ── 2. UNITS (THE SLICER ENGINE) ───────────────────────────────────────────
-- Safety: Drop existing status check to allow new V3 status values
ALTER TABLE IF EXISTS public.units DROP CONSTRAINT IF EXISTS units_status_check;

CREATE TABLE IF NOT EXISTS public.units (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  unit_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  topics_json JSONB DEFAULT '[]',
  content_markdown TEXT,
  content_markdown_prev TEXT, -- Rollback Support
  quiz_json JSONB DEFAULT '[]',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'generating', 'generated', 'failed')),
  estimated_minutes INTEGER DEFAULT 10,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 3. MODULES & QUESTION BANKS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    module_order INT NOT NULL,
    UNIQUE(course_id, module_order)
);

CREATE TABLE IF NOT EXISTS public.question_banks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    options JSONB NOT NULL,
    correct_answer TEXT NOT NULL,
    difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 4. STUDENT PROGRESS & ANALYTICS (MOVED HERE FOR FK SAFETY) ─────────────
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid,
  unit_id uuid REFERENCES public.units(id) ON DELETE CASCADE,
  start_time timestamptz DEFAULT NOW(),
  end_time timestamptz,
  total_pts INTEGER DEFAULT 0,
  quality_score INTEGER DEFAULT 0,
  ping_count INTEGER DEFAULT 0,
  last_ping_at TIMESTAMPTZ,
  completed boolean DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS public.revisions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, 
    unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'overdue')),
    next_review_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    interval_days INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.unit_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    time_spent_seconds INTEGER DEFAULT 0,
    scroll_depth_percentage INTEGER DEFAULT 0,
    last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
    is_completed BOOLEAN DEFAULT FALSE,
    UNIQUE(unit_id, user_id)
);

-- ── 5. INDEXES, SECURITY, & REAL-TIME ──────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_units_course_id ON public.units(course_id);
CREATE INDEX IF NOT EXISTS idx_units_status ON public.units(status);
CREATE INDEX IF NOT EXISTS idx_revisions_due_date ON public.revisions(due_date);
CREATE INDEX IF NOT EXISTS idx_analytics_user_unit ON public.unit_analytics(user_id, unit_id);

ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view units" ON public.units;
CREATE POLICY "Anyone can view units" ON public.units FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Admins can manage units" ON public.units;
CREATE POLICY "Admins can manage units" ON public.units FOR ALL TO authenticated USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'courses') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.courses; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'units') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.units; END IF;
EXCEPTION WHEN OTHERS THEN END $$;