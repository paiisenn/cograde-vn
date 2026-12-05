-- =============================================================================
-- CoGrade.vn V3.2 — IELTS Reading & Listening (0s Auto-Grader)
-- Safe, additive migration (idempotent with IF NOT EXISTS)
-- =============================================================================

-- 1. skill_quizzes: Reading & Listening assignments created by teachers
CREATE TABLE IF NOT EXISTS public.skill_quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  skill TEXT NOT NULL CHECK (skill IN ('READING', 'LISTENING')),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  passage_text TEXT NOT NULL DEFAULT '',
  audio_url TEXT,
  questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  time_limit_minutes INTEGER NOT NULL DEFAULT 20 CHECK (time_limit_minutes BETWEEN 5 AND 90),
  share_slug TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_quizzes_teacher_class
  ON public.skill_quizzes (teacher_id, class_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_skill_quizzes_slug
  ON public.skill_quizzes (share_slug);

-- 2. skill_attempts: Auto-graded student attempts
CREATE TABLE IF NOT EXISTS public.skill_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.skill_quizzes(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  student_name_input TEXT NOT NULL DEFAULT 'Học sinh',
  answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  total_questions INTEGER NOT NULL DEFAULT 1 CHECK (total_questions >= 1),
  band_score NUMERIC(2,1) NOT NULL DEFAULT 0.0 CHECK (band_score >= 0.0 AND band_score <= 9.0),
  duration_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_attempts_teacher_class
  ON public.skill_attempts (teacher_id, class_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_skill_attempts_student
  ON public.skill_attempts (student_id, created_at DESC);

-- 3. Strict 2-Role RLS (Security Layer 3)
ALTER TABLE public.skill_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_attempts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  -- Teachers full access to own quizzes
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'skill_quizzes' AND policyname = 'skill_quizzes_teacher_all'
  ) THEN
    CREATE POLICY skill_quizzes_teacher_all
      ON public.skill_quizzes
      FOR ALL
      TO authenticated
      USING (teacher_id = auth.uid())
      WITH CHECK (teacher_id = auth.uid());
  END IF;

  -- Students can view active quizzes belonging to their class
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'skill_quizzes' AND policyname = 'skill_quizzes_student_select'
  ) THEN
    CREATE POLICY skill_quizzes_student_select
      ON public.skill_quizzes
      FOR SELECT
      TO authenticated
      USING (
        is_active = TRUE
        AND EXISTS (
          SELECT 1 FROM public.students s
          WHERE s.auth_user_id = auth.uid()
            AND s.class_id = skill_quizzes.class_id
        )
      );
  END IF;

  -- Teachers can view attempts in their classes
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'skill_attempts' AND policyname = 'skill_attempts_teacher_select'
  ) THEN
    CREATE POLICY skill_attempts_teacher_select
      ON public.skill_attempts
      FOR SELECT
      TO authenticated
      USING (teacher_id = auth.uid());
  END IF;

  -- Students can view their own attempts
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'skill_attempts' AND policyname = 'skill_attempts_student_select'
  ) THEN
    CREATE POLICY skill_attempts_student_select
      ON public.skill_attempts
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.students s
          WHERE s.id = skill_attempts.student_id
            AND s.auth_user_id = auth.uid()
        )
      );
  END IF;
END $$;
