-- ── VPREPARE AI CREATOR SCHEMA (PHASE 3) ──────────────────────────────
-- Relational infrastructure for Automated AI Content Factory

-- 1. MODULES (Lesson Content)
CREATE TABLE IF NOT EXISTS public.modules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    title text NOT NULL,
    content_markdown text NOT NULL,
    module_order integer NOT NULL,
    created_at timestamptz DEFAULT now(),
    
    -- Ensure modules are unique per course in order
    UNIQUE(course_id, module_order)
);

-- Index for fast course-based module lookups
CREATE INDEX IF NOT EXISTS idx_modules_course ON public.modules(course_id);

-- 2. QUESTION BANK (AI Question Pool)
CREATE TABLE IF NOT EXISTS public.question_banks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
    question_text text NOT NULL,
    options jsonb NOT NULL, -- Format: { "A": "...", "B": "...", "C": "...", "D": "..." }
    correct_answer text NOT NULL, -- e.g. "A"
    difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    created_at timestamptz DEFAULT now()
);

-- Index for fast filtered lookups
CREATE INDEX IF NOT EXISTS idx_question_banks_modular ON public.question_banks(course_id, module_id);
CREATE INDEX IF NOT EXISTS idx_question_banks_difficulty ON public.question_banks(difficulty);

-- 3. USER QUESTION HISTORY (Anti-Repeat & Spaced Repetition)
CREATE TABLE IF NOT EXISTS public.user_question_history (
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    question_id uuid NOT NULL REFERENCES public.question_banks(id) ON DELETE CASCADE,
    is_correct boolean NOT NULL,
    answered_at timestamptz DEFAULT now(),
    
    -- Composite PK prevents duplicate attempts per question unless handled by logic
    -- and ensures unique tracking per user/question pair.
    PRIMARY KEY (user_id, question_id)
);

-- Index for fast anti-repeat lookups (prevents fetching the same question)
CREATE INDEX IF NOT EXISTS idx_user_history_lookup ON public.user_question_history(user_id, question_id);

-- ── SECURITY (RLS) ──────────────────────────────────────────────────

ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_banks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_question_history ENABLE ROW LEVEL SECURITY;

-- Modules: Read all authenticated, Write admin only
CREATE POLICY "Modules: Read All" ON public.modules 
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Modules: Admin Manage" ON public.modules 
    FOR ALL TO authenticated 
    USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

-- Question Bank: Read all authenticated, Write admin only
CREATE POLICY "Question Bank: Read All" ON public.question_banks 
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Question Bank: Admin Manage" ON public.question_banks 
    FOR ALL TO authenticated 
    USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

-- User History: Own Only
CREATE POLICY "User History: Manage Own" ON public.user_question_history 
    FOR ALL TO authenticated 
    USING (auth.uid() = user_id);
