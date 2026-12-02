import "server-only";

export {
  resolveExamIntegritySecret,
  signExamSessionToken,
  verifyExamSessionToken,
  type ExamSessionPayload,
} from "@/lib/security/exam-integrity-core";
