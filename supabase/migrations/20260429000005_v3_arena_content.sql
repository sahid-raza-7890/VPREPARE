-- ============================================================================
-- FILE: 20260429000005_v3_arena_content.sql
-- PURPOSE: Arena questions and tournament data
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.arena_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  q text NOT NULL,
  opts jsonb NOT NULL,
  ans integer NOT NULL,
  difficulty text DEFAULT 'medium',
  category text DEFAULT 'general',
  created_at timestamptz DEFAULT now()
);

-- Seed some Arena questions
INSERT INTO public.arena_questions (q, opts, ans, difficulty, category) VALUES
('Which planet is known as the Red Planet?', '["Venus", "Mars", "Jupiter", "Saturn"]', 1, 'easy', 'Science'),
('What is the capital of France?', '["London", "Berlin", "Paris", "Madrid"]', 2, 'easy', 'Geography'),
('Who painted the Mona Lisa?', '["Picasso", "Van Gogh", "Da Vinci", "Rembrandt"]', 2, 'easy', 'Art'),
('What is the chemical symbol for gold?', '["Gd", "Go", "Ag", "Au"]', 3, 'medium', 'Science'),
('In which year did World War II end?', '["1943", "1944", "1945", "1946"]', 2, 'medium', 'History'),
('What is the square root of 144?', '["10", "11", "12", "14"]', 2, 'easy', 'Math'),
('Which language is primary for Android development?', '["Swift", "Python", "Kotlin", "C#"]', 2, 'medium', 'Tech'),
('What is the largest ocean on Earth?', '["Atlantic", "Indian", "Arctic", "Pacific"]', 3, 'easy', 'Geography'),
('Who wrote "Romeo and Juliet"?', '["Charles Dickens", "William Shakespeare", "Mark Twain", "Jane Austen"]', 1, 'easy', 'Literature'),
('What is the boiling point of water in Celsius?', '["90", "100", "110", "120"]', 1, 'easy', 'Science');
