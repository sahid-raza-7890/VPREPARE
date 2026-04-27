/*
  VPREPARE ULTIMATE V1.1 FIX
  -------------------------
  Source of Truth: Consolidated Platform Schema
  Fixes: Landing Page Counter, Agent 2 Lessons, and Real-time Persistence.
*/

-- 1. CORE SCHEMA REPAIR (PROFILES)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  display_name text,
  role text DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  tier text DEFAULT 'Bronze',
  points integer DEFAULT 0,
  wallet integer DEFAULT 0,
  streak integer DEFAULT 0,
  longest_streak integer DEFAULT 0,
  last_study_date date,
  total_study_time integer DEFAULT 0,
  kyc_verified boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Ensure display_name exists and is populated
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name text;

-- 1.5 LEADERBOARD REPAIR
CREATE TABLE IF NOT EXISTS public.leaderboard (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  global_rank integer DEFAULT 0,
  weekly_rank integer DEFAULT 0,
  total_lai_score integer DEFAULT 0,
  weekly_lai_score integer DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

-- 1.6 COURSES REPAIR
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  difficulty text NOT NULL DEFAULT 'Beginner',
  subject text NOT NULL DEFAULT 'General',
  status text NOT NULL DEFAULT 'published',
  syllabus_json jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Ensure columns exist in case table was created by a different script
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS status text DEFAULT 'published';
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS subject text DEFAULT 'General';
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS syllabus_json jsonb DEFAULT '{}';

-- 2. LESSONS REPAIR (AGENT 2)
CREATE TABLE IF NOT EXISTS public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id text NOT NULL,
  title text NOT NULL,
  content_json jsonb NOT NULL,
  status text DEFAULT 'published' CHECK(status IN ('draft','published')),
  created_at timestamptz DEFAULT now()
);

-- 3. IDENTITY TRIGGERS (SECURITY DEFINER)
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
  
  -- Ensure a leaderboard entry exists
  INSERT INTO public.leaderboard (user_id) 
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. SECURITY (RLS) REPAIR
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- CLEANUP OLD POLICIES
DROP POLICY IF EXISTS "Public can view counts" ON public.profiles;
DROP POLICY IF EXISTS "Public can view course counts" ON public.courses;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can view published courses" ON public.courses;
DROP POLICY IF EXISTS "Anyone can view lessons" ON public.lessons;

-- DYNAMIC POLICY CREATION (Prevents 'column status does not exist' parsing errors)
DO $$
BEGIN
    -- Landing Page Fix
    EXECUTE 'CREATE POLICY "Public can view counts" ON public.profiles FOR SELECT TO anon USING (true)';
    
    -- Course Count Fix
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='courses' AND column_name='status') THEN
        EXECUTE 'CREATE POLICY "Public can view course counts" ON public.courses FOR SELECT TO anon USING (status = ''published'')';
        EXECUTE 'CREATE POLICY "Anyone can view published courses" ON public.courses FOR SELECT TO authenticated USING (status = ''published'')';
    ELSE
        EXECUTE 'CREATE POLICY "Public can view course counts" ON public.courses FOR SELECT TO anon USING (true)';
        EXECUTE 'CREATE POLICY "Anyone can view published courses" ON public.courses FOR SELECT TO authenticated USING (true)';
    END IF;

    -- Lesson Fix
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='lessons' AND column_name='status') THEN
        EXECUTE 'CREATE POLICY "Anyone can view lessons" ON public.lessons FOR SELECT TO authenticated USING (status = ''published'')';
    ELSE
        EXECUTE 'CREATE POLICY "Anyone can view lessons" ON public.lessons FOR SELECT TO authenticated USING (true)';
    END IF;

    EXECUTE 'CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id)';
END $$;

-- 5. REAL-TIME REGISTRATION
-- Note: You must also enable Real-time in the Supabase Dashboard -> Database -> Replication
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.courses;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.lessons;
    END IF;
EXCEPTION WHEN OTHERS THEN 
    -- Ignore errors if table already in publication
END $$;

-- 6. BACKFILL (Fix for missing profiles)
INSERT INTO public.profiles (id, email)
SELECT id, email FROM auth.users
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.leaderboard (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;
