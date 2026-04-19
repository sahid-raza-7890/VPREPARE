-- VPREPARE Migration: Fix missing tables and display_name
-- Ensures profiles, study_sessions, and transactions all exist properly

-- ── 1. Rename 'users' → 'profiles' if needed ────────────────────────────────
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles'
  ) THEN
    EXECUTE 'ALTER TABLE public.users RENAME TO profiles';
  END IF;
END $$;

-- ── 2. Create profiles if still missing ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  display_name text,
  wallet integer DEFAULT 0,
  points integer DEFAULT 0,
  tier text DEFAULT 'Bronze',
  streak_days integer DEFAULT 0,
  streak integer DEFAULT 0,
  last_study_date date DEFAULT NULL,
  longest_streak integer DEFAULT 0,
  streak_freeze integer DEFAULT 0,
  kyc_verified boolean DEFAULT false,
  kyc_name text,
  kyc_phone text,
  total_study_time integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ── 3. Add missing columns defensively ──────────────────────────────────────
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS points integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_study_date date DEFAULT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS longest_streak integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak_freeze integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS kyc_verified boolean DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS kyc_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS kyc_phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS wallet integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tier text DEFAULT 'Bronze';

-- ── 4. Enable RLS ────────────────────────────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='profiles' AND policyname='Users can view own profile') THEN
    CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='profiles' AND policyname='Users can update own profile') THEN
    CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='profiles' AND policyname='Users can insert own profile') THEN
    CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- ── 5. Trigger: create profile on new signup, capturing display_name ─────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'name',
      NEW.raw_user_meta_data->>'full_name',
      split_part(NEW.email, '@', 1)
    )
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    display_name = COALESCE(EXCLUDED.display_name, public.profiles.display_name);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 6. Backfill display_name for ALL existing users ─────────────────────────
UPDATE public.profiles p
SET display_name = COALESCE(
  (SELECT au.raw_user_meta_data->>'name'      FROM auth.users au WHERE au.id = p.id),
  (SELECT au.raw_user_meta_data->>'full_name' FROM auth.users au WHERE au.id = p.id),
  split_part(p.email, '@', 1)
)
WHERE p.display_name IS NULL OR trim(p.display_name) = '';

-- ── 7. Ensure courses table exists (needed by study_sessions FK) ─────────────
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  difficulty text NOT NULL DEFAULT 'easy',
  content jsonb NOT NULL DEFAULT '{}',
  estimated_time integer NOT NULL DEFAULT 15,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='courses' AND policyname='Anyone can view courses') THEN
    CREATE POLICY "Anyone can view courses" ON public.courses FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

-- ── 8. Ensure study_sessions table exists ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id text,
  lesson_name text,
  subject_name text,
  start_time timestamptz NOT NULL DEFAULT NOW(),
  end_time timestamptz,
  engagement_score integer NOT NULL DEFAULT 0,
  scroll_percentage integer NOT NULL DEFAULT 0,
  active_time integer NOT NULL DEFAULT 0,
  checkpoint_completed integer NOT NULL DEFAULT 0,
  quiz_score integer,
  quiz_percentage integer,
  time_spent_sec integer NOT NULL DEFAULT 0,
  scroll_depth integer NOT NULL DEFAULT 0,
  tab_switches integer NOT NULL DEFAULT 0,
  expected_sec integer NOT NULL DEFAULT 0,
  revision_day integer NOT NULL DEFAULT 0,
  lai_score numeric NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT FALSE,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='study_sessions' AND policyname='Users can view own study sessions') THEN
    CREATE POLICY "Users can view own study sessions" ON public.study_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='study_sessions' AND policyname='Users can insert own study sessions') THEN
    CREATE POLICY "Users can insert own study sessions" ON public.study_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='study_sessions' AND policyname='Users can update own study sessions') THEN
    CREATE POLICY "Users can update own study sessions" ON public.study_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- ── 9. Ensure transactions table exists ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'earn',
  category text DEFAULT 'quiz',
  points integer NOT NULL DEFAULT 0,
  rupees numeric(10,2) DEFAULT 0,
  description text,
  status text NOT NULL DEFAULT 'completed',
  reference text,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='transactions' AND policyname='Users can view own transactions') THEN
    CREATE POLICY "Users can view own transactions" ON public.transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='transactions' AND policyname='Users can insert own transactions') THEN
    CREATE POLICY "Users can insert own transactions" ON public.transactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- ── 10. Create indexes ───────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_id ON public.study_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_created_at ON public.study_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id_created_at ON public.transactions(user_id, created_at DESC);
