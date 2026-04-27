/*
  VPREPARE ADMIN SECURITY FIX
  -------------------------
  Adds a secondary PIN layer and hardens the database against role escalation.
*/

-- 1. Add admin_pin column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS admin_pin text;

-- 2. CREATE SECURITY TRIGGER
-- This prevents users from updating their own 'role' or 'admin_pin' via the API.
-- Only someone with SQL Editor access (you) can promote a user to admin.
CREATE OR REPLACE FUNCTION public.protect_admin_fields()
RETURNS trigger AS $$
BEGIN
    -- If the user is NOT a superuser/service_role and is trying to change role or pin
    IF (current_user != 'service_role') THEN
        IF (NEW.role IS DISTINCT FROM OLD.role) THEN
            NEW.role := OLD.role; -- Revert role change
        END IF;
        IF (NEW.admin_pin IS DISTINCT FROM OLD.admin_pin) THEN
            NEW.admin_pin := OLD.admin_pin; -- Revert pin change
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_protect_admin_fields ON public.profiles;
CREATE TRIGGER tr_protect_admin_fields
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_admin_fields();

-- 3. INITIAL ADMIN SETUP (Fill in your email and chosen 6-digit PIN)
-- UPDATE public.profiles 
-- SET role = 'admin', admin_pin = '123456' 
-- WHERE email = 'your@email.com';
