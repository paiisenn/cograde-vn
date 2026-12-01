import {
  calculateIeltsOverallBand,
  GradingResultSchema,
  type GradingResult,
} from "@/lib/schemas/grading";

export interface RawSubmissionForReport {
  status: string;
  student_name_input?: string | null;
  essay_text?: string | null;
  teacher_final_json?: unknown;
  ai_draft_json?: unknown;
  submitted_at?: string | null;
  created_at?: string | null;
  parent_phone?: string | null;
  teacher_id?: string | null;
  student_id?: string | null;
  [key: string]: unknown;
}

export interface RawTeacherForReport {
  display_name?: string | null;
  brand_logo_url?: string | null;
  brand_color?: string | null;
  email?: string | null;
  payment_code?: string | null;
  credits_remaining?: number | null;
  [key: string]: unknown;
}

export interface RawAssignmentForReport {
  title?: string | null;
  prompt_text?: string | null;
  task_type?: string | null;
  [key: string]: unknown;
}

export interface SanitizedPublicReport {
  studentName: string;
  submittedDateVi: string;
  assignmentTitle: string;
  promptText: string;
  essayText: string;
  teacherBrandName: string;
  brandColor: string;
  brandLogoUrl: string | null;
  grading: GradingResult;
}

/**
 * Security Layer 1: Prevent CSS Injection via strict 6-digit hex validation.
 */
export function sanitizeBrandColor(rawColor: string | null | undefined): string {
  if (rawColor && /^#[0-9A-Fa-f]{6}$/.test(rawColor.trim())) {
    return rawColor.trim();
  }
  return "#0F172A";
}

/**
 * Security Layer 1: Block javascript:/data: URIs — allow strictly HTTPS image URLs.
 */
export function sanitizeBrandLogoUrl(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (/^https:\/\/[^\s"'<>]+$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function slugifyStudentFilename(studentName: string): string {
  const normalized = studentName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return normalized || "Hoc-Sinh";
}

/**
 * Security Layer 9 (PII Protection):
 * - Strictly returns `null` unless `status === "TEACHER_APPROVED"`.
 * - Strips all PII & internal fields (`parent_phone`, teacher `email`, `teacher_id`,
 *   `student_id`, `payment_code`, `credits_remaining`, `ai_draft_json`).
 * - Retains ONLY inline annotations with `acceptedByTeacher === true`.
 * - Recalculates `overallBand` deterministically via IDP/BC rounding rules.
 */
export function sanitizePublicReportData(
  rawSubmission: RawSubmissionForReport | null | undefined,
  rawTeacher: RawTeacherForReport | null | undefined,
  rawAssignment: RawAssignmentForReport | null | undefined
): SanitizedPublicReport | null {
  if (!rawSubmission || rawSubmission.status !== "TEACHER_APPROVED") {
    return null;
  }

  const parsed = GradingResultSchema.safeParse(rawSubmission.teacher_final_json);
  if (!parsed.success) {
    return null;
  }

  const approvedAnnotations = parsed.data.inlineAnnotations.filter(
    (ann) => ann.acceptedByTeacher === true
  );

  const verifiedOverallBand = calculateIeltsOverallBand(
    parsed.data.criteria.tr.band,
    parsed.data.criteria.cc.band,
    parsed.data.criteria.lr.band,
    parsed.data.criteria.gra.band
  );

  const dateSource = rawSubmission.submitted_at || rawSubmission.created_at;
  const submittedDateVi = dateSource
    ? new Date(dateSource).toLocaleDateString("vi-VN")
    : new Date().toLocaleDateString("vi-VN");

  return {
    studentName: (rawSubmission.student_name_input || "Học sinh").trim().slice(0, 80),
    submittedDateVi,
    assignmentTitle: (rawAssignment?.title || "Bài luyện IELTS Writing").trim(),
    promptText: (rawAssignment?.prompt_text || "").trim(),
    essayText: (rawSubmission.essay_text || "").trim(),
    teacherBrandName: (rawTeacher?.display_name || "Lớp IELTS").trim().slice(0, 80),
    brandColor: sanitizeBrandColor(rawTeacher?.brand_color),
    brandLogoUrl: sanitizeBrandLogoUrl(rawTeacher?.brand_logo_url),
    grading: {
      ...parsed.data,
      overallBand: verifiedOverallBand,
      inlineAnnotations: approvedAnnotations,
    },
  };
}
