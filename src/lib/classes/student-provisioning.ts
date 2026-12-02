import { randomBytes } from "crypto";

export {
  CreateClassSchema,
  UpdateClassSchema,
  SingleStudentInputSchema,
  BulkCreateStudentsSchema,
  parseExcelStudentPaste,
  formatZaloAccountCards,
  type CreateClassInput,
  type UpdateClassInput,
  type SingleStudentInput,
  type ParsedExcelResult,
  type ProvisionedStudentCard,
} from "@/lib/classes/student-utils";

/**
 * Strips Vietnamese diacritics and returns lowercase ASCII letters/digits only.
 */
export function removeVietnameseDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/**
 * Generates a collision-resistant student username such as `hs_minhquan_a1b2`.
 */
export function generateStudentUsername(
  fullName: string,
  classCode: string,
  existingUsernames: Set<string> = new Set()
): string {
  const asciiName = removeVietnameseDiacritics(fullName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 20);

  const safeName = asciiName || "hocsinh";
  const safeCode = classCode
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 4);

  const base = safeCode ? `hs_${safeName}_${safeCode}` : `hs_${safeName}`;

  if (!existingUsernames.has(base)) {
    existingUsernames.add(base);
    return base;
  }

  for (let i = 2; i <= 999; i++) {
    const candidate = `${base}${i}`;
    if (!existingUsernames.has(candidate)) {
      existingUsernames.add(candidate);
      return candidate;
    }
  }

  const randomSuffix = randomBytes(2).toString("hex");
  const fallback = `${base}_${randomSuffix}`;
  existingUsernames.add(fallback);
  return fallback;
}

const READABLE_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

/**
 * Generates an easy-to-read cryptographic temporary password (default 8 chars,
 * no ambiguous characters like 0/O/1/l/I).
 */
export function generateTemporaryPassword(length = 8): string {
  const safeLength = Math.max(6, Math.min(length, 32));
  const bytes = randomBytes(safeLength);
  let out = "";
  for (let i = 0; i < safeLength; i++) {
    const b = bytes[i] ?? 0;
    out += READABLE_ALPHABET[b % READABLE_ALPHABET.length] ?? "A";
  }
  return out;
}
