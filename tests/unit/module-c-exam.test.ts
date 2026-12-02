import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_OCR_IMAGE_BYTES,
  validateImageMagicBytes,
} from "../../src/lib/security/magic-bytes-core";
import {
  signExamSessionToken,
  verifyExamSessionToken,
} from "../../src/lib/security/exam-integrity-core";

test("Module C: validateImageMagicBytes accepts genuine PNG, JPEG, and WebP", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const webp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);

  assert.equal(validateImageMagicBytes(png, "essay.png").mimeType, "image/png");
  assert.equal(validateImageMagicBytes(jpeg, "essay.jpg").mimeType, "image/jpeg");
  assert.equal(validateImageMagicBytes(webp, "essay.webp").mimeType, "image/webp");
});

test("Module C: validateImageMagicBytes blocks SVG (even renamed to .png) and >5MB files", () => {
  const svgPayload = new TextEncoder().encode(
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
  );
  const resSvg = validateImageMagicBytes(svgPayload, "spoofed.png");
  assert.equal(resSvg.ok, false);
  assert.equal(resSvg.code, "SVG_FORBIDDEN");

  const oversized = new Uint8Array(MAX_OCR_IMAGE_BYTES + 1);
  oversized[0] = 0xff;
  oversized[1] = 0xd8;
  oversized[2] = 0xff;
  const resBig = validateImageMagicBytes(oversized, "huge.jpg");
  assert.equal(resBig.ok, false);
  assert.equal(resBig.code, "FILE_TOO_LARGE");
});

test("Module C: HMAC-SHA256 exam session token binds student_id and detects tampering", () => {
  const secret = "test-exam-secret-123";
  const token = signExamSessionToken(
    {
      submissionId: "sub-001",
      assignmentId: "asg-001",
      studentId: "stu-001",
      startedAtMs: 1_700_000_000_000,
    },
    secret
  );

  const valid = verifyExamSessionToken(
    token,
    { assignmentId: "asg-001", studentId: "stu-001" },
    secret
  );
  assert.equal(valid.ok, true);

  // Wrong student_id must fail
  const wrongStudent = verifyExamSessionToken(
    token,
    { assignmentId: "asg-001", studentId: "stu-999" },
    secret
  );
  assert.equal(wrongStudent.ok, false);

  // Tampered signature must fail
  const tampered = `${token.slice(0, -4)}AAAA`;
  const badSig = verifyExamSessionToken(
    tampered,
    { assignmentId: "asg-001", studentId: "stu-001" },
    secret
  );
  assert.equal(badSig.ok, false);
});
