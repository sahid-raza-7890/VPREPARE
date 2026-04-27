-- ============================================
-- VPREPARE V2 - UNITS TABLE SECURITY
-- ============================================

-- Enable RLS
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;

-- Cleanup existing policies
DROP POLICY IF EXISTS "Anyone can view units" ON public.units;
DROP POLICY IF EXISTS "Admins can manage units" ON public.units;

-- 1. Anyone can view units (needed for Factory UI)
CREATE POLICY "Anyone can view units" 
ON public.units FOR SELECT 
TO authenticated 
USING (true);

-- 2. Admins can manage units (Full access)
CREATE POLICY "Admins can manage units" 
ON public.units FOR ALL 
TO authenticated 
USING (
  (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
);
