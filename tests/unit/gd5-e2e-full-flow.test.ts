import test from "node:test";
import assert from "node:assert/strict";
import {
  formatZaloAccountCards,
  parseExcelStudentPaste,
} from "../../src/lib/classes/student-utils";
import { normalizeStudentLoginEmail } from "../../src/lib/auth/validation";
import {
  signExamSessionToken,
  verifyExamSessionToken,
} from "../../src/lib/security/exam-integrity-core";
import {
  filterExactQuoteAnnotations,
  wrapUntrustedEssay,
} from "../../src/lib/utils/ai-safety";
import { buildTextSegments } from "../../src/lib/utils/text-segments";
import { sanitizePublicReportData } from "../../src/lib/report/public-report";
import { computeClassAnalytics } from "../../src/lib/dashboard/analytics";
import { SAMPLE_STUDIO_SUBMISSION } from "../../src/lib/demo/sample-grading";

test("E2E Full V2 Lifecycle: Excel Students -> Student Auth -> Exam HMAC -> AI Safety -> Studio JSX -> PII Report -> Class Analytics", () => {
  // 1. Teacher pastes students from Excel & generates Zalo Account Cards (GĐ1 Tài)
  const parsed = parseExcelStudentPaste(
    "Họ tên\tSĐT phụ huynh\tBand mục tiêu\nNguyễn Hoàng Phương Nhi\t0901234567\t7.0"
  );
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.students.length, 1);
  const studentRow = parsed.students[0]!;
  const username = "nhi_k14_01";
  const tempPassword = "Cg#84291";
  const zaloCardText = formatZaloAccountCards(
    "IELTS Intensive K14",
    "https://cograde.vn/login",
    [
      {
        fullName: studentRow.fullName,
        username,
        temporaryPassword: tempPassword,
        parentPhone: studentRow.parentPhone,
      },
    ]
  );
  assert.ok(zaloCardText.includes(username));
  assert.ok(zaloCardText.includes(tempPassword));

  // 2. Student logs in via username -> internal auth email (GĐ1 Huỳnh)
  const studentAuthEmail = normalizeStudentLoginEmail(username);
  assert.ok(studentAuthEmail.endsWith("@student.cograde.vn"));

  // 3. Student starts exam -> Server issues HMAC-SHA256 token bound to student_id (GĐ3 Tài)
  const secret = "test-exam-integrity-secret-minimum-32-chars!!";
  const submissionId = "11111111-1111-4111-8111-111111111111";
  const assignmentId = "33333333-3333-4333-8333-333333333333";
  const studentId = "22222222-2222-4222-8222-222222222222";
  const startedAt = "2026-12-02T10:00:00.000Z";
  const startedAtMs = Date.parse(startedAt);
  const token = signExamSessionToken(
    { submissionId, assignmentId, studentId, startedAtMs },
    secret
  );
  const verifiedToken = verifyExamSessionToken(
    token,
    { assignmentId, studentId },
    secret
  );
  assert.equal(verifiedToken.ok, true);

  // 4. AI Engine wraps untrusted essay & verifies exactQuote verbatim match (GĐ2 Tài)
  const wrapped = wrapUntrustedEssay(SAMPLE_STUDIO_SUBMISSION.essayText);
  assert.ok(wrapped.startsWith("<untrusted_student_essay>"));
  const verifiedAnnotations = filterExactQuoteAnnotations(
    SAMPLE_STUDIO_SUBMISSION.essayText,
    SAMPLE_STUDIO_SUBMISSION.grading.inlineAnnotations
  );
  assert.equal(
    verifiedAnnotations.length,
    SAMPLE_STUDIO_SUBMISSION.grading.inlineAnnotations.length
  );

  // 5. Teacher Studio renders Zero-XSS segments preserving 100% of essay characters (GĐ2 Huỳnh)
  const segments = buildTextSegments(
    SAMPLE_STUDIO_SUBMISSION.essayText,
    verifiedAnnotations
  );
  assert.equal(
    segments.map((s) => s.text).join(""),
    SAMPLE_STUDIO_SUBMISSION.essayText
  );

  // 6. Teacher approves -> Public Report strips PII & locks TEACHER_APPROVED (GĐ3 Huỳnh)
  const publicReport = sanitizePublicReportData(
    {
      status: "TEACHER_APPROVED",
      student_name_input: studentRow.fullName,
      essay_text: SAMPLE_STUDIO_SUBMISSION.essayText,
      teacher_final_json: SAMPLE_STUDIO_SUBMISSION.grading,
      parent_phone: studentRow.parentPhone,
      teacher_id: "secret-teacher-id",
      student_id: studentId,
    },
    {
      display_name: "Lớp IELTS Cô Mai Anh",
      brand_color: "#0F172A",
      email: "private@teacher.vn",
    },
    {
      title: "Task 2 — Urban Traffic",
      prompt_text: SAMPLE_STUDIO_SUBMISSION.promptText,
    }
  );
  assert.ok(publicReport);
  assert.equal(JSON.stringify(publicReport).includes("0901234567"), false);
  assert.equal(JSON.stringify(publicReport).includes("private@teacher.vn"), false);

  // 7. Teacher Dashboard Analytics reflects 100% submission & Band score (GĐ4 Huỳnh)
  const analytics = computeClassAnalytics(
    [
      {
        id: "cls-k14",
        name: "IELTS Intensive K14",
        class_code: "K14001",
        target_band: 7.0,
        is_archived: false,
      },
    ],
    [
      {
        id: studentId,
        class_id: "cls-k14",
        full_name: studentRow.fullName,
        username,
        target_band: 7.0,
      },
    ],
    [
      {
        id: "as-1",
        class_id: "cls-k14",
        title: "Task 2 — Urban Traffic",
        task_type: "TASK_2",
        prompt_text: SAMPLE_STUDIO_SUBMISSION.promptText,
        time_limit_minutes: 40,
        strict_mode: true,
        share_slug: "exam-slug-k14",
        is_active: true,
        max_submissions: 60,
        submissions_count: 1,
        created_at: startedAt,
      },
    ],
    [
      {
        id: submissionId,
        assignment_id: "as-1",
        class_id: "cls-k14",
        student_id: studentId,
        student_name_input: studentRow.fullName,
        word_count: 193,
        server_duration_seconds: 1800,
        paste_attempts_blocked: 0,
        tab_switches_count: 0,
        overall_band: publicReport.grading.overallBand,
        teacher_final_json: publicReport.grading,
        ai_draft_json: null,
        public_report_slug: "rep-k14-01",
        status: "TEACHER_APPROVED",
        created_at: startedAt,
      },
    ]
  );

  assert.equal(analytics[0]?.submissionRatePercent, 100);
  assert.equal(analytics[0]?.averageOverall, 6.5);
});
