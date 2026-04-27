-- ============================================
-- VPREPARE V2 ARCHITECTURE REDESIGN
-- PHASE 1: DATABASE FOUNDATION (SLICER)
-- ============================================

-- 1. COURSES TABLE UPDATES
-- ============================================

-- Safely update courses status and generation_status
-- We use DO blocks to handle existing constraints and column updates

DO $$
BEGIN
    -- Add status column if missing, else update type/check if needed
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='courses' AND column_name='status') THEN
        ALTER TABLE public.courses ADD COLUMN status TEXT DEFAULT 'draft';
    END IF;

    -- Add generation_status column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='courses' AND column_name='generation_status') THEN
        ALTER TABLE public.courses ADD COLUMN generation_status TEXT DEFAULT 'idle';
    END IF;

    -- Drop old constraints if they exist to apply new ones
    ALTER TABLE public.courses DROP CONSTRAINT IF EXISTS courses_status_check;
    ALTER TABLE public.courses DROP CONSTRAINT IF EXISTS courses_generation_status_check;

    -- DATA MIGRATION: Map old statuses to new V2 values
    -- 'ready_for_review' -> 'completed'
    UPDATE public.courses SET generation_status = 'completed' WHERE generation_status = 'ready_for_review';
    -- Ensure status is set correctly if it was 'ready_for_review' in some old logic
    UPDATE public.courses SET status = 'ready_for_review' WHERE status = 'published' AND generation_status = 'completed';

    -- Apply V2 lifecycle constraints
    ALTER TABLE public.courses ADD CONSTRAINT courses_status_check 
        CHECK (status IN ('draft', 'ready_for_review', 'published'));
    
    ALTER TABLE public.courses ADD CONSTRAINT courses_generation_status_check 
        CHECK (generation_status IN ('idle', 'processing', 'completed', 'failed'));
END $$;


-- 2. UNITS TABLE (CORE OF MICRO-BATCHING)
-- ============================================

CREATE TABLE IF NOT EXISTS public.units (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,

  unit_number INTEGER NOT NULL,
  title TEXT NOT NULL,

  -- Topics extracted by SLICER
  topics_json JSONB DEFAULT '[]',

  -- Generated later by factory (Phase 2)
  content_markdown TEXT,

  -- Processing state
  status TEXT DEFAULT 'pending'
  CHECK (status IN ('pending', 'generated', 'failed')),

  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 3. INDEXES (PERFORMANCE OPTIMIZATION)
-- ============================================

CREATE INDEX IF NOT EXISTS idx_units_course_id ON public.units(course_id);
CREATE INDEX IF NOT EXISTS idx_units_status ON public.units(status);


-- 4. REAL-TIME REGISTRATION
-- ============================================
-- Ensure units are visible in real-time if required
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.units;
    END IF;
EXCEPTION WHEN OTHERS THEN 
    -- Ignore errors if already in publication
END $$;
