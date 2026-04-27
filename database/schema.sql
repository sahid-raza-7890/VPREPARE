/*
  # VPREPARE Platform - Consolidated Database Schema (v1.1)
  
  ## Overview
  A unified, clean-slate database schema for VPREPARE.
  Includes profiles, courses (v1.1), study sessions (LAI-aware), 
  questions, and gaming economy.
*/

-- ── 1. CORE IDENTITY ──────────────────────────────────────────────────

-- Create profiles table (Replaces 'users')
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  display_name text,
  role text DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  tier text DEFAULT 'Bronze' CHECK (tier IN ('Bronze', 'Silver', 'Gold', 'Platinum')),
  points integer DEFAULT 0,
  wallet integer DEFAULT 0, -- Legacy support
  streak integer DEFAULT 0,
  longest_streak integer DEFAULT 0,
  streak_freeze integer DEFAULT 0,
  last_study_date date,
  total_study_time integer DEFAULT 0,
  kyc_verified boolean DEFAULT false,
  kyc_name text,
  kyc_phone text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ── 2. CONTENT ARCHITECTURE ───────────────────────────────────────────

-- Create courses table (v1.1)
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  subject text NOT NULL,
  syllabus_json jsonb NOT NULL DEFAULT '{}',
  source_file_path text,
  created_by uuid REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  generation_status text NOT NULL DEFAULT 'idle' CHECK (generation_status IN ('idle', 'processing', 'ready_for_review', 'failed')),
  created_at timestamptz DEFAULT now()
);

-- Create lessons table
CREATE TABLE IF NOT EXISTS public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id text NOT NULL, -- Ties back to the syllabus_json module index/id
  title text NOT NULL,
  content_json jsonb NOT NULL,
  status text DEFAULT 'draft' CHECK(status IN ('draft','published')),
  created_at timestamptz DEFAULT now()
);

-- Create questions table
CREATE TABLE IF NOT EXISTS public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL,
  correct_answer text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  subject text NOT NULL,
  tags text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- ── 3. LEARNING ANALYTICS (LAI) ───────────────────────────────────────

-- Create study sessions table (Unified)
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id text,
  lesson_name text,
  subject_name text,
  start_time timestamptz DEFAULT now(),
  end_time timestamptz,
  active_time integer DEFAULT 0,
  time_spent_sec integer DEFAULT 0,
  expected_sec integer DEFAULT 0,
  scroll_percentage integer DEFAULT 0,
  scroll_depth integer DEFAULT 0,
  tab_switches integer DEFAULT 0,
  checkpoint_completed integer DEFAULT 0,
  quiz_score integer,
  quiz_percentage integer,
  lai_score numeric DEFAULT 0,
  revision_day integer DEFAULT 0,
  completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create quiz attempts table
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.study_sessions(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  user_answer text NOT NULL,
  is_correct boolean NOT NULL,
  time_taken integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ── 4. ECONOMY & GAMIFICATION ────────────────────────────────────────

-- Create leaderboard table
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

-- Create transactions table
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('earn', 'redeem', 'penalty', 'bonus')),
  category text NOT NULL DEFAULT 'quiz',
  points integer NOT NULL DEFAULT 0,
  rupees numeric(10,2) DEFAULT 0,
  description text,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  reference text,
  created_at timestamptz DEFAULT now()
);

-- Create revisions table (Spaced Repetition)
CREATE TABLE IF NOT EXISTS public.revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  lesson_name text NOT NULL,
  due_date timestamptz NOT NULL,
  day_num integer NOT NULL CHECK (day_num IN (1, 3, 7)),
  completed boolean NOT NULL DEFAULT false,
  score integer DEFAULT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create ad views table
CREATE TABLE IF NOT EXISTS public.ad_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ad_type text NOT NULL CHECK (ad_type IN ('mandatory', 'rewarded')),
  viewed_at timestamptz DEFAULT now(),
  pts_earned integer NOT NULL DEFAULT 0
);

-- ── 5. STORAGE & INFRASTRUCTURE ───────────────────────────────────────

-- Initialize Storage Bucket for Curriculum Architect
INSERT INTO storage.buckets (id, name, public)
VALUES ('vprepare-uploads', 'vprepare-uploads', false)
ON CONFLICT (id) DO NOTHING;

-- Policies for storage (Admins only)
CREATE POLICY \"Admins can upload documents\"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'vprepare-uploads' AND
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY \"Admins can view own documents\"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'vprepare-uploads' AND
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- ── 6. FUNCTIONS & TRIGGERS ───────────────────────────────────────────

-- Automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  
  INSERT INTO public.leaderboard (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ── 7. SECURITY (RLS) ─────────────────────────────────────────────────

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_views ENABLE ROW LEVEL SECURITY;

-- Profiles: Own view/update
CREATE POLICY \"Users can view own profile\" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY \"Users can update own profile\" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY \"Anyone can view profile count\" ON public.profiles FOR SELECT USING (true); -- For landing page counter

-- Courses: Read for all, Write for admins
CREATE POLICY \"Anyone can view published courses\" ON public.courses FOR SELECT TO authenticated USING (status = 'published' OR created_by = auth.uid());
CREATE POLICY \"Admins can manage courses\" ON public.courses FOR ALL TO authenticated USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

-- Study Sessions: Own only
CREATE POLICY \"Users can manage own sessions\" ON public.study_sessions FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Questions: Read all
CREATE POLICY \"Authenticated users can view questions\" ON public.questions FOR SELECT TO authenticated USING (true);

-- Gaming Economy: Own only
CREATE POLICY \"Users can view own economy data\" ON public.transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY \"Users can view own revisions\" ON public.revisions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ── 8. INDEXES ────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.study_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_questions_course ON public.questions(course_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_revisions_user_due ON public.revisions(user_id, completed, due_date);

-- ── 9. SEED DATA (Clean v1.1 Samples) ─────────────────────────────────

-- Insert sample courses
INSERT INTO public.courses (title, subject, difficulty, syllabus_json, status) VALUES
(
  'Mathematics Fundamentals',
  'Math',
  'Beginner',
  '{\"course_title\": \"Mathematics Fundamentals\", \"difficulty_level\": \"Beginner\", \"modules\": [{\"module_number\": 1, \"module_title\": \"Algebra Basics\", \"topics\": [{\"topic_title\": \"Understanding Variables\", \"lai_dimension\": \"E\"}]}]}'::jsonb,
  'draft'
),
(
  'Introduction to Computer Science',
  'Computer Science',
  'Intermediate',
  '{\"course_title\": \"Introduction to Computer Science\", \"difficulty_level\": \"Intermediate\", \"modules\": [{\"module_number\": 1, \"module_title\": \"Programming Basics\", \"topics\": [{\"topic_title\": \"Variables and Types\", \"lai_dimension\": \"Q\"}]}]}'::jsonb,
  'draft'
);
