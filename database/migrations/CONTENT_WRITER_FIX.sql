/*
  VPREPARE CONTENT WRITER & STORY BOOKS FIX
  -----------------------------------------
  Ensures the database schema supports verified authors and technical narratives.
*/

-- 1. Create stories table
CREATE TABLE IF NOT EXISTS public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  genre text NOT NULL,
  content text NOT NULL,
  preview text,
  author text DEFAULT 'Verified Author',
  emoji text DEFAULT '📖',
  theme_gradient text,
  accent_color text,
  created_at timestamptz DEFAULT now()
);

-- 2. Create author_applications table
CREATE TABLE IF NOT EXISTS public.author_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text NOT NULL,
  reason text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz DEFAULT now()
);

-- 3. Enable RLS
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.author_applications ENABLE ROW LEVEL SECURITY;

-- 4. Policies
DROP POLICY IF EXISTS "Anyone can view stories" ON public.stories;
CREATE POLICY "Anyone can view stories" ON public.stories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage stories" ON public.stories;
CREATE POLICY "Admins can manage stories" ON public.stories 
  FOR ALL TO authenticated 
  USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

DROP POLICY IF EXISTS "Users can apply for author" ON public.author_applications;
CREATE POLICY "Users can apply for author" ON public.author_applications 
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own application" ON public.author_applications;
CREATE POLICY "Users can view own application" ON public.author_applications 
  FOR SELECT TO authenticated 
  USING (auth.uid() = user_id);

-- 5. Enable Realtime for stories
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.stories;
    END IF;
EXCEPTION WHEN OTHERS THEN 
    -- Ignore if already in publication
END $$;
