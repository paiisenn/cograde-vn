import { z } from "zod";

export interface FieldValidationResult {
  valid: boolean;
  messageVi?: string;
}

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STUDENT_INTERNAL_DOMAIN = "student.cograde.vn";

/**
 * Real-time email validation catching malformed syntax and suspicious
 * single-character domain names such as `test1@g.com`.
 */
export function validateEmailRealtime(rawEmail: string): FieldValidationResult {
  const email = rawEmail.trim();
  if (!email) {
    return { valid: false, messageVi: "Vui lòng nhập địa chỉ email." };
  }
  if (email.length > 254 || !BASIC_EMAIL_REGEX.test(email)) {
    return {
      valid: false,
      messageVi: "Email chưa đúng định dạng (ví dụ: co.mai@gmail.com).",
    };
  }

  const parts = email.split("@");
  const localPart = parts[0] ?? "";
  const domainPart = parts[1] ?? "";
  const domainLabels = domainPart.split(".");
  const primaryDomain = domainLabels[0] ?? "";
  const tld = domainLabels[domainLabels.length - 1] ?? "";

  if (localPart.length < 1 || localPart.length > 64) {
    return { valid: false, messageVi: "Phần tên email không hợp lệ." };
  }

  if (primaryDomain.length < 2) {
    return {
      valid: false,
      messageVi:
        "Tên miền email quá ngắn (ví dụ: bạn có gõ nhầm '@g.com' thay vì '@gmail.com'?).",
    };
  }

  if (tld.length < 2 || !/^[a-zA-Z]{2,}$/.test(tld)) {
    return {
      valid: false,
      messageVi: "Đuôi tên miền email không hợp lệ.",
    };
  }

  return { valid: true };
}

export function validatePasswordRealtime(
  password: string
): FieldValidationResult {
  if (!password) {
    return { valid: false, messageVi: "Vui lòng nhập mật khẩu." };
  }
  if (password.length < 8) {
    return {
      valid: false,
      messageVi: "Mật khẩu cần tối thiểu 8 ký tự.",
    };
  }
  if (password.length > 128) {
    return {
      valid: false,
      messageVi: "Mật khẩu không được vượt quá 128 ký tự.",
    };
  }
  return { valid: true };
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string
): FieldValidationResult {
  if (!confirmPassword) {
    return { valid: false, messageVi: "Vui lòng nhập lại mật khẩu." };
  }
  if (password !== confirmPassword) {
    return {
      valid: false,
      messageVi: "Mật khẩu nhập lại chưa khớp.",
    };
  }
  return { valid: true };
}

/**
 * Converts a teacher-provisioned student username (e.g. `hs_minhquan`)
 * into its Supabase Auth email identity (`hs_minhquan@student.cograde.vn`),
 * or preserves a full email if already provided.
 */
export function normalizeStudentLoginEmail(rawIdentifier: string): string {
  const cleaned = rawIdentifier.trim().toLowerCase();
  if (!cleaned) return "";
  if (cleaned.includes("@")) {
    return cleaned;
  }
  const safeUsername = cleaned.replace(/[^a-z0-9._-]/g, "");
  return safeUsername ? `${safeUsername}@${STUDENT_INTERNAL_DOMAIN}` : "";
}

/**
 * Prevents Open Redirect vulnerabilities on auth callbacks & login redirects.
 * Only allows internal relative paths starting with a single `/`.
 */
export function sanitizeRedirectPath(
  rawRedirect: string | null | undefined,
  fallback: string
): string {
  if (!rawRedirect) return fallback;
  const trimmed = rawRedirect.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.startsWith("/api/")
  ) {
    return fallback;
  }
  return trimmed;
}

export const RegisterTeacherSchema = z
  .object({
    fullName: z.string().trim().min(2, "Họ tên cần tối thiểu 2 ký tự.").max(80),
    email: z.string().trim().email("Email chưa đúng định dạng.").max(254),
    password: z.string().min(8, "Mật khẩu cần tối thiểu 8 ký tự.").max(128),
  })
  .strict();

export type RegisterTeacherInput = z.infer<typeof RegisterTeacherSchema>;
