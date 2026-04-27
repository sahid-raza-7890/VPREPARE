-- ── VPREPARE DATABASE: CASCADE DELETION FIX ─────────────────────────
-- Ensure that deleting a course automatically removes all associated 
-- modules and question banks without foreign key violations.

-- 1. Modules Cascade
ALTER TABLE public.modules
DROP CONSTRAINT IF EXISTS modules_course_id_fkey,
ADD CONSTRAINT modules_course_id_fkey
FOREIGN KEY (course_id)
REFERENCES public.courses(id)
ON DELETE CASCADE;

-- 2. Question Bank Cascade
ALTER TABLE public.question_banks
DROP CONSTRAINT IF EXISTS question_banks_module_id_fkey,
ADD CONSTRAINT question_banks_module_id_fkey
FOREIGN KEY (module_id)
REFERENCES public.modules(id)
ON DELETE CASCADE;

ALTER TABLE public.question_banks
DROP CONSTRAINT IF EXISTS question_banks_course_id_fkey,
ADD CONSTRAINT question_banks_course_id_fkey
FOREIGN KEY (course_id)
REFERENCES public.courses(id)
ON DELETE CASCADE;

-- 3. Verification Query
-- SELECT conname, confrelid::regclass, confdeltype 
-- FROM pg_constraint 
-- WHERE conname LIKE '%fkey' AND confrelid::regclass::text IN ('courses', 'modules');
