-- ============================================
-- VPREPARE V2 ARCHITECTURE REDESIGN
-- PHASE 2: THE GRANULAR FACTORY
-- ============================================

-- 1. ADD QUIZ_JSON TO UNITS TABLE
-- ============================================

ALTER TABLE public.units 
ADD COLUMN IF NOT EXISTS quiz_json JSONB DEFAULT '[]';

-- Optional: Ensure status constraint is updated if needed, 
-- though Phase 1 already covers 'pending', 'generated', 'failed'.
