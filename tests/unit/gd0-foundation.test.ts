import test from "node:test";
import assert from "node:assert/strict";
import {
  getSanitizedSupabaseUrl,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "../../src/lib/supabase/config-check";
import {
  calculateIeltsOverallBand,
  GradingResultSchema,
} from "../../src/lib/schemas/grading";

test("getSanitizedSupabaseUrl strips accidental /rest/v1/ and trailing slashes", () => {
  assert.equal(
    getSanitizedSupabaseUrl("https://abcxyz.supabase.co/rest/v1/"),
    "https://abcxyz.supabase.co"
  );
  assert.equal(
    getSanitizedSupabaseUrl("  https://abcxyz.supabase.co///  "),
    "https://abcxyz.supabase.co"
  );
  assert.equal(getSanitizedSupabaseUrl(""), "");
});

test("isSupabaseConfigured rejects placeholder values and accepts real HTTPS config", () => {
  assert.equal(
    isSupabaseConfigured(
      "https://your-project-ref.supabase.co",
      "your-supabase-anon-key"
    ),
    false
  );
  assert.equal(
    isSupabaseConfigured(
      "https://abcxyz.supabase.co/rest/v1/",
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.realkey"
    ),
    true
  );
  assert.equal(
    isSupabaseAdminConfigured(
      "https://abcxyz.supabase.co",
      "your-supabase-service-role-key"
    ),
    false
  );
});

test("calculateIeltsOverallBand matches official IDP/BC rounding rules", () => {
  assert.equal(calculateIeltsOverallBand(6.5, 6.0, 6.5, 6.0), 6.5); // 6.25 -> 6.5
  assert.equal(calculateIeltsOverallBand(7.0, 6.5, 7.0, 6.5), 7.0); // 6.75 -> 7.0
  assert.equal(calculateIeltsOverallBand(6.0, 6.0, 6.5, 6.0), 6.0); // 6.125 -> 6.0
  assert.equal(calculateIeltsOverallBand(6.5, 6.5, 7.0, 6.5), 6.5); // 6.625 -> 6.5
  assert.equal(calculateIeltsOverallBand(9.0, 9.0, 9.0, 9.0), 9.0);
});

test("GradingResultSchema enforces strict validation and rejects extra fields", () => {
  const validPayload = {
    taskType: "TASK_2" as const,
    wordCount: 278,
    overallBand: 6.5,
    criteria: {
      tr: {
        band: 6.5,
        summaryVi: "Trả lời đủ các vế của đề bài.",
        strengthsVi: ["Có luận điểm rõ ràng"],
        improvementsVi: ["Cần thêm ví dụ cụ thể"],
      },
      cc: {
        band: 6.0,
        summaryVi: "Chia đoạn hợp lý.",
        strengthsVi: ["Bố cục 4 đoạn rõ ràng"],
        improvementsVi: ["Giảm lặp từ nối đầu câu"],
      },
      lr: {
        band: 6.5,
        summaryVi: "Từ vựng chủ đề môi trường khá tốt.",
        strengthsVi: ["Dùng được collocation học thuật"],
        improvementsVi: ["Tránh lặp từ 'very big'"],
      },
      gra: {
        band: 6.5,
        summaryVi: "Cấu trúc câu đa dạng.",
        strengthsVi: ["Có câu phức mệnh đề quan hệ"],
        improvementsVi: ["Chú ý hòa hợp chủ vị"],
      },
    },
    inlineAnnotations: [
      {
        id: "ann-1",
        type: "GRAMMAR_ERROR" as const,
        exactQuote: "governments has to invest",
        suggestion: "governments have to invest",
        explanationVi: "Chủ ngữ số nhiều đi với 'have'.",
        acceptedByTeacher: true,
      },
    ],
    upgradedEssay: "In many rapidly growing cities, traffic congestion has become a pressing challenge...",
    topVocabToLearn: [
      {
        term: "pressing environmental challenge",
        meaningVi: "thách thức môi trường cấp bách",
        exampleInContext: "Air pollution is a pressing environmental challenge.",
      },
    ],
    parentReportCard: {
      studentAttitudeVi: "Em hoàn thành bài đủ 278 từ đúng hạn.",
      keyStrengthVi: "Em nắm chắc yêu cầu đề bài và lập luận rõ ràng.",
      nextWeekFocusVi: "Rà soát lỗi chia động từ số ít/số nhiều.",
    },
  };

  assert.equal(GradingResultSchema.safeParse(validPayload).success, true);

  const tampered = { ...validPayload, unexpectedField: "xss" };
  assert.equal(GradingResultSchema.safeParse(tampered).success, false);
});
