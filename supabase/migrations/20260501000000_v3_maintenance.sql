-- ============================================================================
-- FILE: 20260501000000_V3_MAINTENANCE.sql
-- PURPOSE: Fix missing tables, remove sample data, and expand features.
-- ============================================================================

-- ── 1. CLEANUP FAKE DATA ───────────────────────────────────────────────────
-- Remove all existing courses, questions, and videos that were added as samples
DELETE FROM public.questions;
DELETE FROM public.courses;
DELETE FROM public.videos;

-- ── 2. VIDEOS (HISTORICAL SCENARIOS) ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  thumbnail TEXT,
  video_src TEXT NOT NULL,
  category TEXT,
  duration TEXT,
  duration_sec INTEGER,
  era TEXT,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view videos" ON public.videos;
CREATE POLICY "Public can view videos" ON public.videos FOR SELECT TO authenticated USING (true);

-- ── 3. DAILY CHALLENGES ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.daily_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic TEXT NOT NULL,
  title TEXT NOT NULL,
  language TEXT NOT NULL,
  code_snippet TEXT NOT NULL,
  reward INTEGER DEFAULT 10,
  explanation TEXT,
  correct_answer INTEGER NOT NULL, -- 0-indexed
  options JSONB NOT NULL DEFAULT '[]',
  read_time TEXT DEFAULT '5 min',
  theme TEXT DEFAULT 'from-blue-600 to-indigo-700',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.daily_challenges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view challenges" ON public.daily_challenges;
CREATE POLICY "Public can view challenges" ON public.daily_challenges FOR SELECT TO authenticated USING (true);

-- ── 4. COMMUNITY MESSAGES ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.community_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel TEXT NOT NULL DEFAULT 'global-chat',
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_image BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view messages" ON public.community_messages;
CREATE POLICY "Public can view messages" ON public.community_messages FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Users can post messages" ON public.community_messages;
CREATE POLICY "Users can post messages" ON public.community_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- ── 5. SEED SAMPLE DATA (OPTIONAL BUT RECOMMENDED FOR TESTING) ──────────────
-- Only seeding the Daily Challenge for now as requested.

INSERT INTO public.daily_challenges (topic, title, language, code_snippet, reward, explanation, correct_answer, options, read_time, theme) VALUES
('Closures', 'What is the output of this JS snippet?', 'JavaScript', 'function outer() {\\n  let count = 0;\\n  return function() {\\n    return ++count;\\n  };\\n}\\nconst counter = outer();\\nconsole.log(counter());\\nconsole.log(counter());', 25, 'The inner function maintains access to the outer functions scope even after it has finished executing.', 1, '["1, 1", "1, 2", "undefined, undefined", "ReferenceError"]', '3 min', 'from-brand to-indigo-600');

-- ── 6. NOTIFY SCHEMA RELOAD ────────────────────────────────────────────────
NOTIFY pgrst, 'reload schema';
