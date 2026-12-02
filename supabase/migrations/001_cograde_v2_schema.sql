-- =============================================================================
-- CoGrade.vn V2 — Unified PostgreSQL Schema, 2-Role RLS, Triggers & Atomic RPCs
-- Security Layers: 2 (Parameterized SQL), 3 (100% RLS + Anti-IDOR),
--                  6 (Atomic Credit & 10-Class Free Quota), 7 (Idempotent SePay)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLES (6 Normalized V2 Tables)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.teachers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT 'Giáo viên IELTS',
  brand_logo_url TEXT,
  brand_color TEXT NOT NULL DEFAULT '#0F172A'
    CHECK (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  credits_remaining INTEGER NOT NULL DEFAULT 15 CHECK (credits_remaining >= 0),
  plan_tier TEXT NOT NULL DEFAULT 'free'
    CHECK (plan_tier IN ('free', 'class_plus', 'pro')),
  plan_expires_at TIMESTAMPTZ,
  payment_code TEXT NOT NULL UNIQUE
    CHECK (payment_code ~ '^CG[A-F0-9]{8}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  class_code TEXT NOT NULL UNIQUE,
  target_band NUMERIC(2,1) CHECK (target_band >= 0.0 AND target_band <= 9.0),
  description TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  username TEXT NOT NULL UNIQUE CHECK (char_length(trim(username)) BETWEEN 3 AND 64),
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 1 AND 80),
  parent_phone TEXT,
  target_band NUMERIC(2,1) CHECK (target_band >= 0.0 AND target_band <= 9.0),
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  task_type TEXT NOT NULL CHECK (task_type IN ('TASK_1', 'TASK_2')),
  prompt_text TEXT NOT NULL CHECK (char_length(trim(prompt_text)) BETWEEN 10 AND 1500),
  prompt_image_url TEXT,
  time_limit_minutes INTEGER NOT NULL DEFAULT 40 CHECK (time_limit_minutes BETWEEN 10 AND 120),
  strict_mode BOOLEAN NOT NULL DEFAULT TRUE,
  share_slug TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  max_submissions INTEGER NOT NULL DEFAULT 60 CHECK (max_submissions BETWEEN 1 AND 500),
  submissions_count INTEGER NOT NULL DEFAULT 0 CHECK (submissions_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  student_name_input TEXT NOT NULL CHECK (char_length(trim(student_name_input)) BETWEEN 1 AND 80),
  essay_text TEXT NOT NULL DEFAULT '',
  handwritten_image_url TEXT,
  word_count INTEGER NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  server_duration_seconds INTEGER CHECK (server_duration_seconds >= 0),
  paste_attempts_blocked INTEGER NOT NULL DEFAULT 0 CHECK (paste_attempts_blocked >= 0),
  tab_switches_count INTEGER NOT NULL DEFAULT 0 CHECK (tab_switches_count >= 0),
  ai_draft_json JSONB,
  teacher_final_json JSONB,
  overall_band NUMERIC(2,1) CHECK (overall_band >= 0.0 AND overall_band <= 9.0),
  public_report_slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'STARTED'
    CHECK (status IN ('STARTED', 'SUBMITTED', 'AI_GRADED', 'TEACHER_APPROVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  bank_transaction_id TEXT NOT NULL UNIQUE,
  payment_code TEXT NOT NULL,
  amount_vnd INTEGER NOT NULL CHECK (amount_vnd > 0),
  package_type TEXT NOT NULL
    CHECK (package_type IN ('CLASS_PLUS_99K', 'PACK_149K', 'PRO_299K')),
  credits_granted INTEGER NOT NULL DEFAULT 0 CHECK (credits_granted >= 0),
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('COMPLETED', 'IGNORED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. INDEXES
-- -----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_classes_teacher_active
  ON public.classes (teacher_id, is_archived);

CREATE INDEX IF NOT EXISTS idx_students_class_id
  ON public.students (class_id);

CREATE INDEX IF NOT EXISTS idx_students_teacher_id
  ON public.students (teacher_id);

CREATE INDEX IF NOT EXISTS idx_assignments_teacher_class
  ON public.assignments (teacher_id, class_id);

CREATE INDEX IF NOT EXISTS idx_submissions_teacher_created
  ON public.submissions (teacher_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_student_id
  ON public.submissions (student_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_class_id
  ON public.submissions (class_id);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_teacher
  ON public.payment_transactions (teacher_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 3. TRIGGERS (Auto-Timestamp, Teacher Onboarding, Billing Field Protection)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_teachers_updated_at ON public.teachers;
CREATE TRIGGER trg_teachers_updated_at
  BEFORE UPDATE ON public.teachers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_classes_updated_at ON public.classes;
CREATE TRIGGER trg_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_assignments_updated_at ON public.assignments;
CREATE TRIGGER trg_assignments_updated_at
  BEFORE UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_submissions_updated_at ON public.submissions;
CREATE TRIGGER trg_submissions_updated_at
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create public.teachers ONLY for teacher signups (skip role='student')
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_payment_code TEXT;
BEGIN
  v_role := COALESCE(
    NEW.raw_app_meta_data ->> 'role',
    NEW.raw_user_meta_data ->> 'role',
    'teacher'
  );
  IF v_role <> 'teacher' THEN
    RETURN NEW;
  END IF;

  v_payment_code := 'CG' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 8));

  INSERT INTO public.teachers (id, email, display_name, credits_remaining, plan_tier, payment_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, NEW.id::text || '@cograde.vn'),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), 'Giáo viên IELTS'),
    15,
    'free',
    v_payment_code
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Block client-side tampering of billing/quota columns on public.teachers
CREATE OR REPLACE FUNCTION public.protect_teacher_billing_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) IN ('anon', 'authenticated') THEN
    IF NEW.credits_remaining IS DISTINCT FROM OLD.credits_remaining
       OR NEW.plan_tier IS DISTINCT FROM OLD.plan_tier
       OR NEW.plan_expires_at IS DISTINCT FROM OLD.plan_expires_at
       OR NEW.payment_code IS DISTINCT FROM OLD.payment_code THEN
      RAISE EXCEPTION 'Forbidden: billing fields can only be modified by server RPC';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_teacher_billing_fields ON public.teachers;
CREATE TRIGGER trg_protect_teacher_billing_fields
  BEFORE UPDATE ON public.teachers
  FOR EACH ROW EXECUTE FUNCTION public.protect_teacher_billing_fields();

-- -----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (100% Enabled — 2 Roles: Teacher & Student)
-- -----------------------------------------------------------------------------

ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Teachers
DROP POLICY IF EXISTS teachers_select_own ON public.teachers;
CREATE POLICY teachers_select_own ON public.teachers
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS teachers_update_own ON public.teachers;
CREATE POLICY teachers_update_own ON public.teachers
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Classes (Teacher full CRUD on own; Student read-only on enrolled class)
DROP POLICY IF EXISTS classes_teacher_all ON public.classes;
CREATE POLICY classes_teacher_all ON public.classes
  FOR ALL USING (auth.uid() = teacher_id) WITH CHECK (auth.uid() = teacher_id);

DROP POLICY IF EXISTS classes_student_select ON public.classes;
CREATE POLICY classes_student_select ON public.classes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.class_id = classes.id
        AND s.auth_user_id = auth.uid()
    )
  );

-- Students (Teacher full CRUD on own; Student read-only on own profile)
DROP POLICY IF EXISTS students_teacher_all ON public.students;
CREATE POLICY students_teacher_all ON public.students
  FOR ALL USING (auth.uid() = teacher_id) WITH CHECK (auth.uid() = teacher_id);

DROP POLICY IF EXISTS students_self_select ON public.students;
CREATE POLICY students_self_select ON public.students
  FOR SELECT USING (auth.uid() = auth_user_id);

-- Assignments (Teacher full CRUD on own; Student read-only on active class assignments)
DROP POLICY IF EXISTS assignments_teacher_all ON public.assignments;
CREATE POLICY assignments_teacher_all ON public.assignments
  FOR ALL USING (auth.uid() = teacher_id) WITH CHECK (auth.uid() = teacher_id);

DROP POLICY IF EXISTS assignments_student_select ON public.assignments;
CREATE POLICY assignments_student_select ON public.assignments
  FOR SELECT USING (
    is_active = TRUE
    AND EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.class_id = assignments.class_id
        AND s.auth_user_id = auth.uid()
    )
  );

-- Submissions (Teacher full CRUD on own; Student read-only on own submissions)
DROP POLICY IF EXISTS submissions_teacher_all ON public.submissions;
CREATE POLICY submissions_teacher_all ON public.submissions
  FOR ALL USING (auth.uid() = teacher_id) WITH CHECK (auth.uid() = teacher_id);

DROP POLICY IF EXISTS submissions_student_select ON public.submissions;
CREATE POLICY submissions_student_select ON public.submissions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = submissions.student_id
        AND s.auth_user_id = auth.uid()
    )
  );

-- Payment Transactions (Teacher read-only on own; writes strictly via service_role RPC)
DROP POLICY IF EXISTS payment_transactions_teacher_select ON public.payment_transactions;
CREATE POLICY payment_transactions_teacher_select ON public.payment_transactions
  FOR SELECT USING (auth.uid() = teacher_id);

-- -----------------------------------------------------------------------------
-- 5. ATOMIC RPC FUNCTIONS (Service-Role Only — Security Layers 2, 6, 7)
-- -----------------------------------------------------------------------------

-- RPC 1: Atomic Credit Deduction (Anti-Wallet Draining / Race Condition)
CREATE OR REPLACE FUNCTION public.deduct_teacher_credit_atomic(p_teacher_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_remaining INTEGER;
BEGIN
  UPDATE public.teachers
  SET credits_remaining = credits_remaining - 1
  WHERE id = p_teacher_id
    AND credits_remaining > 0
  RETURNING credits_remaining INTO v_remaining;

  IF NOT FOUND THEN
    RETURN -1;
  END IF;

  RETURN v_remaining;
END;
$$;

-- RPC 2: Atomic Class Creation with 10-Class Free Tier Quota Guard (V2)
CREATE OR REPLACE FUNCTION public.create_class_with_quota_check(
  p_teacher_id UUID,
  p_name TEXT,
  p_target_band NUMERIC DEFAULT NULL,
  p_description TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan_tier TEXT;
  v_plan_expires_at TIMESTAMPTZ;
  v_active_count INTEGER;
  v_has_unlimited BOOLEAN;
  v_class_code TEXT;
  v_created public.classes%ROWTYPE;
BEGIN
  SELECT plan_tier, plan_expires_at
  INTO v_plan_tier, v_plan_expires_at
  FROM public.teachers
  WHERE id = p_teacher_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NOT_FOUND');
  END IF;

  v_has_unlimited := (
    v_plan_tier IN ('class_plus', 'pro')
    AND (v_plan_expires_at IS NULL OR v_plan_expires_at > NOW())
  );

  IF NOT v_has_unlimited THEN
    SELECT COUNT(*) INTO v_active_count
    FROM public.classes
    WHERE teacher_id = p_teacher_id
      AND is_archived = FALSE;

    IF v_active_count >= 10 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'code', 'CLASS_LIMIT_REACHED',
        'activeCount', v_active_count,
        'limit', 10
      );
    END IF;
  END IF;

  v_class_code := UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 6));

  INSERT INTO public.classes (teacher_id, name, class_code, target_band, description)
  VALUES (p_teacher_id, TRIM(p_name), v_class_code, p_target_band, NULLIF(TRIM(COALESCE(p_description, '')), ''))
  RETURNING * INTO v_created;

  RETURN jsonb_build_object(
    'ok', true,
    'class', jsonb_build_object(
      'id', v_created.id,
      'teacher_id', v_created.teacher_id,
      'name', v_created.name,
      'class_code', v_created.class_code,
      'target_band', v_created.target_band,
      'description', v_created.description,
      'is_archived', v_created.is_archived,
      'created_at', v_created.created_at
    )
  );
END;
$$;

-- RPC 3: Atomic SePay Webhook Processor for all 3 V2 Pricing Tiers (99K / 149K / 299K)
CREATE OR REPLACE FUNCTION public.process_sepay_webhook_atomic(
  p_bank_tx_id TEXT,
  p_payment_code TEXT,
  p_amount_vnd INTEGER,
  p_raw_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_teacher public.teachers%ROWTYPE;
  v_package_type TEXT;
  v_credits_granted INTEGER := 0;
  v_new_tier TEXT;
  v_new_expires TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_teacher
  FROM public.teachers
  WHERE payment_code = UPPER(TRIM(p_payment_code))
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'TEACHER_NOT_FOUND');
  END IF;

  IF p_amount_vnd >= 299000 THEN
    v_package_type := 'PRO_299K';
    v_credits_granted := 250;
    v_new_tier := 'pro';
    v_new_expires := GREATEST(COALESCE(v_teacher.plan_expires_at, NOW()), NOW()) + INTERVAL '30 days';
  ELSIF p_amount_vnd >= 149000 THEN
    v_package_type := 'PACK_149K';
    v_credits_granted := 60;
    v_new_tier := v_teacher.plan_tier;
    v_new_expires := v_teacher.plan_expires_at;
  ELSIF p_amount_vnd >= 99000 THEN
    v_package_type := 'CLASS_PLUS_99K';
    v_credits_granted := 0;
    -- Do NOT extend an active Pro (299k) expiration with a 99k payment
    IF v_teacher.plan_tier = 'pro' AND v_teacher.plan_expires_at > NOW() THEN
      v_new_tier := 'pro';
      v_new_expires := v_teacher.plan_expires_at;
    ELSE
      v_new_tier := 'class_plus';
      v_new_expires := GREATEST(COALESCE(v_teacher.plan_expires_at, NOW()), NOW()) + INTERVAL '30 days';
    END IF;
  ELSE
    RETURN jsonb_build_object('ok', false, 'code', 'INSUFFICIENT_AMOUNT');
  END IF;

  INSERT INTO public.payment_transactions (
    teacher_id, bank_transaction_id, payment_code, amount_vnd,
    package_type, credits_granted, raw_payload, status
  )
  VALUES (
    v_teacher.id, p_bank_tx_id, v_teacher.payment_code, p_amount_vnd,
    v_package_type, v_credits_granted, COALESCE(p_raw_payload, '{}'::jsonb), 'COMPLETED'
  );

  UPDATE public.teachers
  SET credits_remaining = credits_remaining + v_credits_granted,
      plan_tier = v_new_tier,
      plan_expires_at = v_new_expires
  WHERE id = v_teacher.id;

  RETURN jsonb_build_object(
    'ok', true,
    'processed', true,
    'teacherId', v_teacher.id,
    'packageType', v_package_type,
    'creditsGranted', v_credits_granted,
    'planTier', v_new_tier
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'ok', true,
      'idempotent_duplicate', true,
      'bankTransactionId', p_bank_tx_id
    );
END;
$$;

-- Restrict RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.deduct_teacher_credit_atomic(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deduct_teacher_credit_atomic(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.create_class_with_quota_check(UUID, TEXT, NUMERIC, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_class_with_quota_check(UUID, TEXT, NUMERIC, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.process_sepay_webhook_atomic(TEXT, TEXT, INTEGER, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_sepay_webhook_atomic(TEXT, TEXT, INTEGER, JSONB) TO service_role;

-- Guard against Free-tier 10-class bypass via unarchiving classes
CREATE OR REPLACE FUNCTION public.guard_class_unarchive_quota()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan_tier TEXT;
  v_plan_expires_at TIMESTAMPTZ;
  v_active_count INTEGER;
  v_has_unlimited BOOLEAN;
BEGIN
  IF OLD.is_archived = TRUE AND NEW.is_archived = FALSE THEN
    SELECT plan_tier, plan_expires_at
    INTO v_plan_tier, v_plan_expires_at
    FROM public.teachers
    WHERE id = NEW.teacher_id
    FOR UPDATE;

    v_has_unlimited := (
      v_plan_tier IN ('class_plus', 'pro')
      AND (v_plan_expires_at IS NULL OR v_plan_expires_at > NOW())
    );

    IF NOT v_has_unlimited THEN
      SELECT COUNT(*) INTO v_active_count
      FROM public.classes
      WHERE teacher_id = NEW.teacher_id
        AND is_archived = FALSE;

      IF v_active_count >= 10 THEN
        RAISE EXCEPTION 'CLASS_LIMIT_REACHED: Free tier allows max 10 active classes';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_class_unarchive_quota ON public.classes;
CREATE TRIGGER trg_guard_class_unarchive_quota
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.guard_class_unarchive_quota();

-- RPC 4: Atomic Assignment Submissions Counter (prevents race & max_submissions bypass)
CREATE OR REPLACE FUNCTION public.increment_assignment_submissions_atomic(p_assignment_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.assignments
  SET submissions_count = submissions_count + 1
  WHERE id = p_assignment_id
    AND is_active = TRUE
    AND submissions_count < max_submissions;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_assignment_submissions_atomic(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_assignment_submissions_atomic(UUID) TO service_role;
