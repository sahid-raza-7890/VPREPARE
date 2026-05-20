-- Add the tier column safely
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS tier text DEFAULT 'school';

-- Enforce V3 Enterprise strictness: Only allow these 3 specific values
ALTER TABLE public.courses DROP CONSTRAINT IF EXISTS courses_tier_check;
ALTER TABLE public.courses ADD CONSTRAINT courses_tier_check 
CHECK (tier IN ('school', 'intermediate', 'college'));