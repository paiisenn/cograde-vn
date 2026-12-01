import test from "node:test";
import assert from "node:assert/strict";
import { buildTextSegments } from "../../src/lib/utils/text-segments";
import type { InlineAnnotation } from "../../src/lib/schemas/grading";

test("buildTextSegments preserves 100% of text when there are no annotations", () => {
  const essay = "Traffic congestion is a major issue in modern cities.";
  const segments = buildTextSegments(essay, []);
  assert.equal(segments.length, 1);
  assert.equal(segments[0]?.kind, "text");
  assert.equal(segments[0]?.text, essay);
});

test("buildTextSegments preserves exact characters, spaces, and punctuation sequentially", () => {
  const essay = "Governments has to invest in very big problem areas.";
  const annotations: InlineAnnotation[] = [
    {
      id: "1",
      type: "GRAMMAR_ERROR",
      exactQuote: "Governments has to invest",
      suggestion: "Governments have to invest",
      explanationVi: "Chia động từ số nhiều.",
      acceptedByTeacher: true,
    },
    {
      id: "2",
      type: "VOCAB_UPGRADE",
      exactQuote: "very big problem",
      suggestion: "pressing challenge",
      explanationVi: "Nâng cấp collocation.",
      acceptedByTeacher: true,
    },
  ];

  const segments = buildTextSegments(essay, annotations);
  const reconstructed = segments.map((s) => s.text).join("");
  assert.equal(reconstructed, essay);
  assert.equal(segments.filter((s) => s.kind === "annotation").length, 2);
});

test("buildTextSegments handles overlapping annotations safely without tearing text", () => {
  const essay = "The very big problem affects everyone.";
  const annotations: InlineAnnotation[] = [
    {
      id: "a",
      type: "VOCAB_UPGRADE",
      exactQuote: "very big problem",
      suggestion: "pressing challenge",
      explanationVi: "Nâng cấp từ vựng.",
      acceptedByTeacher: true,
    },
    {
      id: "b",
      type: "GRAMMAR_ERROR",
      exactQuote: "big problem affects",
      suggestion: "challenge affects",
      explanationVi: "Chồng lấn với annotation a.",
      acceptedByTeacher: true,
    },
  ];

  const segments = buildTextSegments(essay, annotations);
  assert.equal(segments.map((s) => s.text).join(""), essay);
  assert.equal(segments.filter((s) => s.kind === "annotation").length, 1);
});

test("buildTextSegments sorts out-of-order annotations and skips ignored ones", () => {
  const essay = "First phrase here. Second phrase there.";
  const annotations: InlineAnnotation[] = [
    {
      id: "second",
      type: "PRAISE",
      exactQuote: "Second phrase",
      suggestion: "Giữ nguyên",
      explanationVi: "Tốt.",
      acceptedByTeacher: true,
    },
    {
      id: "first",
      type: "COHERENCE_TIP",
      exactQuote: "First phrase",
      suggestion: "Initial phrase",
      explanationVi: "Rõ hơn.",
      acceptedByTeacher: true,
    },
    {
      id: "ignored",
      type: "GRAMMAR_ERROR",
      exactQuote: "here.",
      suggestion: "there.",
      explanationVi: "Đã bỏ qua.",
      acceptedByTeacher: false,
    },
  ];

  const segments = buildTextSegments(essay, annotations);
  const annIds = segments
    .filter((s) => s.kind === "annotation")
    .map((s) => s.annotation.id);

  assert.deepEqual(annIds, ["first", "second"]);
  assert.equal(segments.map((s) => s.text).join(""), essay);
});

test("buildTextSegments keeps XSS payload as inert plain text (Zero-XSS)", () => {
  const xssEssay = 'Hello <script>alert("xss")</script> world.';
  const annotations: InlineAnnotation[] = [
    {
      id: "xss",
      type: "GRAMMAR_ERROR",
      exactQuote: '<script>alert("xss")</script>',
      suggestion: "removed",
      explanationVi: "Dữ liệu văn bản thuần.",
      acceptedByTeacher: true,
    },
  ];

  const segments = buildTextSegments(xssEssay, annotations);
  assert.equal(segments.map((s) => s.text).join(""), xssEssay);
  assert.equal(segments[1]?.kind, "annotation");
  assert.equal(segments[1]?.text, '<script>alert("xss")</script>');
});
