ALTER TABLE users
  ADD COLUMN IF NOT EXISTS points integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_study_date date DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS longest_streak integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_freeze integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS kyc_verified boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS kyc_name text,
  ADD COLUMN IF NOT EXISTS kyc_phone text,
  ADD COLUMN IF NOT EXISTS display_name text;

UPDATE users
SET
  points = COALESCE(points, wallet, 0),
  streak = COALESCE(streak, streak_days, 0),
  longest_streak = COALESCE(longest_streak, streak_days, 0)
WHERE true;

ALTER TABLE study_sessions
  ADD COLUMN IF NOT EXISTS quiz_percentage integer,
  ADD COLUMN IF NOT EXISTS time_spent_sec integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS scroll_depth integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tab_switches integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS revision_day integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS expected_sec integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subject_name text,
  ADD COLUMN IF NOT EXISTS lesson_id text,
  ADD COLUMN IF NOT EXISTS lesson_name text;

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('earn', 'redeem', 'penalty', 'bonus')),
  category text NOT NULL,
  points integer NOT NULL,
  rupees numeric(10,2) DEFAULT 0,
  description text,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id_created_at
  ON transactions(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  lesson_name text NOT NULL,
  due_date timestamptz NOT NULL,
  day_num integer NOT NULL CHECK (day_num IN (1, 3, 7)),
  completed boolean NOT NULL DEFAULT false,
  score integer DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_revisions_user_due
  ON revisions(user_id, completed, due_date);

CREATE TABLE IF NOT EXISTS ad_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ad_type text NOT NULL CHECK (ad_type IN ('mandatory', 'rewarded')),
  viewed_at timestamptz NOT NULL DEFAULT now(),
  pts_earned integer NOT NULL DEFAULT 0
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own revisions"
  ON revisions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own ad views"
  ON ad_views FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
