import test from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeBrandColor,
  sanitizeBrandLogoUrl,
  sanitizePublicReportData,
  slugifyStudentFilename,
} from "../../src/lib/report/public-report";
import { SAMPLE_STUDIO_SUBMISSION } from "../../src/lib/demo/sample-grading";

test("sanitizeBrandColor enforces strict 6-digit hex and blocks CSS injection", () => {
  assert.equal(sanitizeBrandColor("#059669"), "#059669");
  assert.equal(sanitizeBrandColor("red; background:url(javascript:alert(1))"), "#0F172A");
  assert.equal(sanitizeBrandColor(null), "#0F172A");
});

test("sanitizeBrandLogoUrl allows only https URLs and blocks javascript/data URIs", () => {
  assert.equal(
    sanitizeBrandLogoUrl("https://cdn.example.com/logo.png"),
    "https://cdn.example.com/logo.png"
  );
  assert.equal(sanitizeBrandLogoUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeBrandLogoUrl("data:image/svg+xml,<svg/>"), null);
  assert.equal(sanitizeBrandLogoUrl("http://insecure.example/a.png"), null);
});

test("slugifyStudentFilename normalizes Vietnamese diacritics safely", () => {
  assert.equal(
    slugifyStudentFilename("Nguyễn Hoàng Phương Nhi"),
    "Nguyen-Hoang-Phuong-Nhi"
  );
  assert.equal(slugifyStudentFilename("Đặng Minh Quân"), "Dang-Minh-Quan");
});

test("sanitizePublicReportData returns null when status is not TEACHER_APPROVED", () => {
  const pending = sanitizePublicReportData(
    {
      status: "AI_GRADED",
      student_name_input: "Nguyễn Minh Quân",
      essay_text: SAMPLE_STUDIO_SUBMISSION.essayText,
      teacher_final_json: SAMPLE_STUDIO_SUBMISSION.grading,
    },
    { display_name: "Lớp IELTS Cô Mai Anh" },
    { title: "Task 2", prompt_text: SAMPLE_STUDIO_SUBMISSION.promptText }
  );
  assert.equal(pending, null);
});

test("sanitizePublicReportData strips PII, excludes unapproved annotations, and recalculates overallBand", () => {
  const gradingWithRejectedAndTamperedOverall = {
    ...SAMPLE_STUDIO_SUBMISSION.grading,
    overallBand: 9.0, // Tampered value should be recalculated to 6.5
    inlineAnnotations: [
      ...SAMPLE_STUDIO_SUBMISSION.grading.inlineAnnotations.slice(0, 2),
      {
        ...SAMPLE_STUDIO_SUBMISSION.grading.inlineAnnotations[2]!,
        acceptedByTeacher: false,
      },
    ],
  };

  const result = sanitizePublicReportData(
    {
      status: "TEACHER_APPROVED",
      student_name_input: "Nguyễn Hoàng Phương Nhi",
      essay_text: SAMPLE_STUDIO_SUBMISSION.essayText,
      teacher_final_json: gradingWithRejectedAndTamperedOverall,
      ai_draft_json: { secret: "draft" },
      parent_phone: "0901234567",
      teacher_id: "secret-teacher-uuid",
      student_id: "secret-student-uuid",
    },
    {
      display_name: "Lớp IELTS Cô Mai Anh",
      brand_color: "#0F172A",
      email: "teacher-private@gmail.com",
      payment_code: "CG12345678",
      credits_remaining: 42,
    },
    {
      title: "Task 2",
      prompt_text: SAMPLE_STUDIO_SUBMISSION.promptText,
    }
  );

  assert.ok(result);
  assert.equal(result.grading.overallBand, 6.5);
  assert.equal(result.grading.inlineAnnotations.length, 2);

  // Ensure zero PII leaked anywhere in serialized output
  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("0901234567"), false);
  assert.equal(serialized.includes("teacher-private@gmail.com"), false);
  assert.equal(serialized.includes("CG12345678"), false);
  assert.equal(serialized.includes("secret-teacher-uuid"), false);
  assert.equal(serialized.includes("ai_draft_json"), false);
});
