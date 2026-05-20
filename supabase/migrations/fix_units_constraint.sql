-- Fix the units_status_check constraint to include all required values
ALTER TABLE public.units DROP CONSTRAINT IF EXISTS units_status_check;
ALTER TABLE public.units ADD CONSTRAINT units_status_check 
CHECK (status IN ('pending', 'generating', 'generated', 'failed'));
