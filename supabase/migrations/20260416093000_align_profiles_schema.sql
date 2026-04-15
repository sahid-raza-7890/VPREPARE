DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'users'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'profiles'
  ) THEN
    EXECUTE 'ALTER TABLE public.users RENAME TO profiles';
  END IF;
END $$;

ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS points INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS longest_streak INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS last_study_date DATE DEFAULT NULL;
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS streak_freeze INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS kyc_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS kyc_name TEXT;
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS kyc_phone TEXT;
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS streak INTEGER DEFAULT 0;

UPDATE profiles
SET
  points = COALESCE(points, wallet, 0),
  streak = COALESCE(streak, streak_days, 0),
  longest_streak = COALESCE(longest_streak, streak_days, 0)
WHERE TRUE;

ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS scroll_depth INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS tab_switches INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS lai_score NUMERIC DEFAULT 0;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS revision_day INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS quiz_percentage INTEGER;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS time_spent_sec INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS expected_sec INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS subject_name TEXT;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS lesson_id TEXT;
ALTER TABLE IF EXISTS study_sessions ADD COLUMN IF NOT EXISTS lesson_name TEXT;

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'earn',
  category TEXT DEFAULT 'quiz',
  points INTEGER NOT NULL DEFAULT 0,
  rupees NUMERIC(10,2) DEFAULT 0,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'completed',
  reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'quiz';
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS reference TEXT;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS rupees NUMERIC(10,2) DEFAULT 0;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'completed';

CREATE TABLE IF NOT EXISTS revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  lesson_name TEXT NOT NULL,
  due_date TIMESTAMPTZ NOT NULL,
  day_num INTEGER NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  score INTEGER DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ad_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  ad_type TEXT NOT NULL,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  pts_earned INTEGER NOT NULL DEFAULT 0
);
