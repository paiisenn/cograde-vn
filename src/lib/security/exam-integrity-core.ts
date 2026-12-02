import { createHmac, timingSafeEqual } from "crypto";

export interface ExamSessionPayload {
  submissionId: string;
  assignmentId: string;
  studentId: string;
  startedAtMs: number;
}

const DEV_ONLY_FALLBACK_SECRET = "cograde-dev-only-exam-integrity-secret-32c";

/**
 * Resolves the dedicated EXAM_INTEGRITY_SECRET.
 * Security Layer 11 (Fail-Closed in Production):
 * - NEVER reuses SUPABASE_SERVICE_ROLE_KEY.
 * - Throws if EXAM_INTEGRITY_SECRET is missing or < 32 chars in production.
 */
export function resolveExamIntegritySecret(overrideSecret?: string): string {
  const candidate = (overrideSecret ?? process.env.EXAM_INTEGRITY_SECRET ?? "").trim();

  if (candidate.length >= 32) {
    return candidate;
  }

  if (overrideSecret && overrideSecret.trim().length > 0) {
    return overrideSecret.trim();
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("EXAM_SECRET_NOT_CONFIGURED");
  }

  return DEV_ONLY_FALLBACK_SECRET;
}

/**
 * Security Layer 11 (Server-Side Exam Integrity HMAC-SHA256):
 * Issues a tamper-proof token bound to `submissionId`, `assignmentId`, `studentId`,
 * and `startedAtMs`.
 */
export function signExamSessionToken(
  payload: ExamSessionPayload,
  overrideSecret?: string
): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", resolveExamIntegritySecret(overrideSecret))
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${sig}`;
}

export function verifyExamSessionToken(
  token: string,
  expected: { assignmentId: string; studentId: string },
  overrideSecret?: string
): { ok: true; payload: ExamSessionPayload } | { ok: false; reason: string } {
  if (!token || !token.includes(".")) {
    return { ok: false, reason: "MALFORMED_TOKEN" };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { ok: false, reason: "MALFORMED_TOKEN" };
  }

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return { ok: false, reason: "MALFORMED_TOKEN" };
  }

  const expectedSig = createHmac(
    "sha256",
    resolveExamIntegritySecret(overrideSecret)
  )
    .update(encodedPayload)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as ExamSessionPayload;

    if (
      !parsed.submissionId ||
      parsed.assignmentId !== expected.assignmentId ||
      parsed.studentId !== expected.studentId ||
      typeof parsed.startedAtMs !== "number"
    ) {
      return { ok: false, reason: "CONTEXT_MISMATCH" };
    }

    return { ok: true, payload: parsed };
  } catch {
    return { ok: false, reason: "INVALID_PAYLOAD" };
  }
}
