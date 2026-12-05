-- =============================================================================
-- CoGrade.vn V3.1 — Teacher Prompt Library (PDF/DOCX/Image OCR) & Teacher Style Note
-- Safe, additive migration (idempotent with IF NOT EXISTS)
-- =============================================================================

-- 1. Add Teacher Style Note to teachers table (max 240 chars)
ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS teacher_style_note TEXT NOT NULL DEFAULT '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'teachers_style_note_length_check'
  ) THEN
    ALTER TABLE public.teachers
      ADD CONSTRAINT teachers_style_note_length_check
      CHECK (char_length(teacher_style_note) <= 240);
  END IF;
END $$;

-- 2. Create teacher_prompts table for Teacher Document / Prompt Library
CREATE TABLE IF NOT EXISTS public.teacher_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  task_type TEXT NOT NULL DEFAULT 'TASK_2' CHECK (task_type IN ('TASK_1', 'TASK_2')),
  topic TEXT NOT NULL DEFAULT 'General' CHECK (char_length(trim(topic)) BETWEEN 1 AND 60),
  prompt_text TEXT NOT NULL CHECK (char_length(trim(prompt_text)) BETWEEN 10 AND 3000),
  source_type TEXT NOT NULL DEFAULT 'manual'
    CHECK (source_type IN ('manual', 'pdf', 'docx', 'image', 'txt')),
  source_filename TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_teacher_prompts_teacher_created
  ON public.teacher_prompts (teacher_id, created_at DESC);

-- 3. Strict Row Level Security (Security Layer 3)
ALTER TABLE public.teacher_prompts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'teacher_prompts'
      AND policyname = 'teacher_prompts_select_own'
  ) THEN
    CREATE POLICY teacher_prompts_select_own
      ON public.teacher_prompts
      FOR SELECT
      TO authenticated
      USING (teacher_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'teacher_prompts'
      AND policyname = 'teacher_prompts_insert_own'
  ) THEN
    CREATE POLICY teacher_prompts_insert_own
      ON public.teacher_prompts
      FOR INSERT
      TO authenticated
      WITH CHECK (teacher_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'teacher_prompts'
      AND policyname = 'teacher_prompts_update_own'
  ) THEN
    CREATE POLICY teacher_prompts_update_own
      ON public.teacher_prompts
      FOR UPDATE
      TO authenticated
      USING (teacher_id = auth.uid())
      WITH CHECK (teacher_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'teacher_prompts'
      AND policyname = 'teacher_prompts_delete_own'
  ) THEN
    CREATE POLICY teacher_prompts_delete_own
      ON public.teacher_prompts
      FOR DELETE
      TO authenticated
      USING (teacher_id = auth.uid());
  END IF;
END $$;
