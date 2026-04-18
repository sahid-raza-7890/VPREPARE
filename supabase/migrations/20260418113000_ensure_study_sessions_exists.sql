CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id TEXT,
  lesson_name TEXT,
  subject_name TEXT,
  start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_time TIMESTAMPTZ,
  engagement_score INTEGER NOT NULL DEFAULT 0,
  scroll_percentage INTEGER NOT NULL DEFAULT 0,
  active_time INTEGER NOT NULL DEFAULT 0,
  checkpoint_completed INTEGER NOT NULL DEFAULT 0,
  quiz_score INTEGER,
  quiz_percentage INTEGER,
  time_spent_sec INTEGER NOT NULL DEFAULT 0,
  scroll_depth INTEGER NOT NULL DEFAULT 0,
  tab_switches INTEGER NOT NULL DEFAULT 0,
  expected_sec INTEGER NOT NULL DEFAULT 0,
  revision_day INTEGER NOT NULL DEFAULT 0,
  lai_score NUMERIC NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_id ON public.study_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_course_id ON public.study_sessions(course_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_created_at ON public.study_sessions(created_at DESC);

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'study_sessions'
      AND policyname = 'Users can view own study sessions'
  ) THEN
    CREATE POLICY "Users can view own study sessions"
      ON public.study_sessions FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'study_sessions'
      AND policyname = 'Users can insert own study sessions'
  ) THEN
    CREATE POLICY "Users can insert own study sessions"
      ON public.study_sessions FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'study_sessions'
      AND policyname = 'Users can update own study sessions'
  ) THEN
    CREATE POLICY "Users can update own study sessions"
      ON public.study_sessions FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
