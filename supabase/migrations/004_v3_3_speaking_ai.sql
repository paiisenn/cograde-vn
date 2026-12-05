-- =============================================================================
-- CoGrade.vn V3.3 — IELTS Speaking AI (Audio Recording + 4-Criteria Evaluation)
-- Safe, additive migration (idempotent with IF NOT EXISTS)
-- =============================================================================

-- 1. speaking_tasks: Part 1 / Part 2 (Cue Card) / Part 3 speaking assignments
CREATE TABLE IF NOT EXISTS public.speaking_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  part TEXT NOT NULL DEFAULT 'PART_2' CHECK (part IN ('PART_1', 'PART_2', 'PART_3')),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  prompt_text TEXT NOT NULL CHECK (char_length(trim(prompt_text)) BETWEEN 10 AND 2000),
  cue_card_bullets JSONB NOT NULL DEFAULT '[]'::jsonb,
  prep_seconds INTEGER NOT NULL DEFAULT 60 CHECK (prep_seconds BETWEEN 0 AND 180),
  max_record_seconds INTEGER NOT NULL DEFAULT 120 CHECK (max_record_seconds BETWEEN 30 AND 300),
  share_slug TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_speaking_tasks_teacher_class
  ON public.speaking_tasks (teacher_id, class_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_speaking_tasks_slug
  ON public.speaking_tasks (share_slug);

-- 2. speaking_submissions: Student transcript + AI draft + Teacher approved 4 criteria
CREATE TABLE IF NOT EXISTS public.speaking_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES public.speaking_tasks(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  student_name_input TEXT NOT NULL DEFAULT 'Học sinh',
  transcript_text TEXT NOT NULL DEFAULT '',
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  ai_draft_json JSONB,
  teacher_final_json JSONB,
  overall_band NUMERIC(2,1) CHECK (overall_band >= 0.0 AND overall_band <= 9.0),
  status TEXT NOT NULL DEFAULT 'SUBMITTED'
    CHECK (status IN ('SUBMITTED', 'AI_GRADED', 'TEACHER_APPROVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_speaking_submissions_teacher_class
  ON public.speaking_submissions (teacher_id, class_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_speaking_submissions_student
  ON public.speaking_submissions (student_id, created_at DESC);

-- 3. Strict 2-Role RLS (Security Layer 3)
ALTER TABLE public.speaking_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speaking_submissions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'speaking_tasks' AND policyname = 'speaking_tasks_teacher_all'
  ) THEN
    CREATE POLICY speaking_tasks_teacher_all
      ON public.speaking_tasks
      FOR ALL
      TO authenticated
      USING (teacher_id = auth.uid())
      WITH CHECK (teacher_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'speaking_tasks' AND policyname = 'speaking_tasks_student_select'
  ) THEN
    CREATE POLICY speaking_tasks_student_select
      ON public.speaking_tasks
      FOR SELECT
      TO authenticated
      USING (
        is_active = TRUE
        AND EXISTS (
          SELECT 1 FROM public.students s
          WHERE s.auth_user_id = auth.uid()
            AND s.class_id = speaking_tasks.class_id
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'speaking_submissions' AND policyname = 'speaking_submissions_teacher_all'
  ) THEN
    CREATE POLICY speaking_submissions_teacher_all
      ON public.speaking_submissions
      FOR ALL
      TO authenticated
      USING (teacher_id = auth.uid())
      WITH CHECK (teacher_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'speaking_submissions' AND policyname = 'speaking_submissions_student_select'
  ) THEN
    CREATE POLICY speaking_submissions_student_select
      ON public.speaking_submissions
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.students s
          WHERE s.id = speaking_submissions.student_id
            AND s.auth_user_id = auth.uid()
        )
      );
  END IF;
END $$;
