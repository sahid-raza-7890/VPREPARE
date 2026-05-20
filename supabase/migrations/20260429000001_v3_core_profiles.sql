-- ============================================================================
-- FILE: 01_CORE_USERS.sql (V3 Final)
-- PURPOSE: Profiles, Leaderboard, Security, and Storage Infrastructure
-- ============================================================================

-- ── 1. PROFILES & ECONOMY ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  display_name text,
  role text DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  admin_pin text, 
  tier text DEFAULT 'Bronze',
  points integer DEFAULT 0,
  wallet integer DEFAULT 0,
  streak integer DEFAULT 0,
  last_study_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ── 1b. AUTH TRIGGER (AUTO-CREATE PROFILE) ────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, role, points, wallet)
  VALUES (
    new.id,
    new.email,
    new.raw_user_meta_data->>'display_name',
    COALESCE(new.raw_user_meta_data->>'role', 'student'),
    500, -- Welcome Bonus
    500
  );
  
  INSERT INTO public.leaderboard (user_id)
  VALUES (new.id);
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 2. LEADERBOARD ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.leaderboard (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  total_lai_score integer DEFAULT 0,
  weekly_lai_score integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

-- ── 3. ADMIN SECURITY TRIGGER ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.protect_admin_fields()
RETURNS trigger AS $$
BEGIN
  IF (TG_OP = 'UPDATE' AND (OLD.role <> NEW.role OR OLD.admin_pin <> NEW.admin_pin)) THEN
    IF current_setting('role') = 'authenticated' THEN
        RAISE EXCEPTION 'Access Denied: Administrative fields are locked.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_protect_admin_fields ON public.profiles;
CREATE TRIGGER tr_protect_admin_fields BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_admin_fields();

-- ── 4. STORAGE INFRASTRUCTURE & POLICIES ───────────────────────────────────
INSERT INTO storage.buckets (id, name, public) VALUES ('vprepare-uploads', 'vprepare-uploads', false) ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "Authenticated users can upload documents" ON storage.objects;
CREATE POLICY "Authenticated users can upload documents" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'vprepare-uploads');

DROP POLICY IF EXISTS "Admins can view all documents" ON storage.objects;
CREATE POLICY "Admins can view all documents" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'vprepare-uploads' AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

DROP POLICY IF EXISTS "Admins can delete documents" ON storage.objects;
CREATE POLICY "Admins can delete documents" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'vprepare-uploads' AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');