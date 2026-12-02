import { z } from "zod";

export const CreateClassSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tên lớp học.")
      .max(120, "Tên lớp tối đa 120 ký tự."),
    targetBand: z
      .number()
      .min(0)
      .max(9)
      .refine((v) => Math.round(v * 2) === v * 2, {
        message: "Band mục tiêu phải chia hết cho 0.5 (từ 0.0 đến 9.0).",
      })
      .nullable()
      .optional(),
    description: z.string().trim().max(400).nullable().optional(),
  })
  .strict();

export const UpdateClassSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    targetBand: z
      .number()
      .min(0)
      .max(9)
      .refine((v) => Math.round(v * 2) === v * 2, {
        message: "Band mục tiêu phải chia hết cho 0.5.",
      })
      .nullable()
      .optional(),
    description: z.string().trim().max(400).nullable().optional(),
    isArchived: z.boolean().optional(),
  })
  .strict();

export const SingleStudentInputSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, "Họ tên học sinh không được để trống.")
      .max(80, "Họ tên tối đa 80 ký tự."),
    parentPhone: z
      .string()
      .trim()
      .max(24, "SĐT phụ huynh tối đa 24 ký tự.")
      .nullable()
      .optional(),
    targetBand: z
      .number()
      .min(0)
      .max(9)
      .refine((v) => Math.round(v * 2) === v * 2, {
        message: "Band mục tiêu phải theo bước 0.5.",
      })
      .nullable()
      .optional(),
  })
  .strict();

export const BulkCreateStudentsSchema = z
  .object({
    students: z
      .array(SingleStudentInputSchema)
      .min(1, "Cần ít nhất 1 học sinh.")
      .max(60, "Mỗi lần tạo hàng loạt tối đa 60 học sinh."),
  })
  .strict();

export type CreateClassInput = z.infer<typeof CreateClassSchema>;
export type UpdateClassInput = z.infer<typeof UpdateClassSchema>;
export type SingleStudentInput = z.infer<typeof SingleStudentInputSchema>;

export interface ParsedExcelResult {
  students: SingleStudentInput[];
  errors: string[];
}

/**
 * Client-safe parser for copy-pasted student lists from Excel / Google Sheets
 * (tab-separated), pipe-separated (`Họ tên | SĐT phụ huynh | Band mục tiêu`), or CSV.
 */
export function parseExcelStudentPaste(rawText: string): ParsedExcelResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const students: SingleStudentInput[] = [];
  const errors: string[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx] ?? "";
    const lineNumber = idx + 1;

    let cols: string[];
    if (line.includes("\t")) {
      cols = line.split("\t").map((c) => c.trim());
    } else if (line.includes("|")) {
      cols = line.split("|").map((c) => c.trim());
    } else if (line.includes(",")) {
      cols = line.split(",").map((c) => c.trim());
    } else {
      cols = [line];
    }

    const fullName = cols[0] ?? "";
    const parentPhone = cols[1] ? cols[1].replace(/\s+/g, "") : null;
    const rawBand = cols[2] ?? "";

    if (
      idx === 0 &&
      /^(họ\s*tên|ho\s*ten|full\s*name|tên\s*học\s*sinh)/i.test(fullName)
    ) {
      continue;
    }

    if (!fullName || fullName.length > 80) {
      errors.push(`Dòng ${lineNumber}: Họ tên không hợp lệ.`);
      continue;
    }

    let targetBand: number | null = null;
    if (rawBand) {
      const normalizedBand = Number(rawBand.replace(",", "."));
      if (
        Number.isNaN(normalizedBand) ||
        normalizedBand < 0 ||
        normalizedBand > 9 ||
        Math.round(normalizedBand * 2) !== normalizedBand * 2
      ) {
        errors.push(
          `Dòng ${lineNumber} (${fullName}): Band mục tiêu "${rawBand}" phải từ 0.0–9.0 theo bước 0.5.`
        );
        continue;
      }
      targetBand = normalizedBand;
    }

    students.push({
      fullName,
      parentPhone: parentPhone || null,
      targetBand,
    });
  }

  return { students, errors };
}

export interface ProvisionedStudentCard {
  fullName: string;
  username: string;
  temporaryPassword: string;
  parentPhone?: string | null;
}

/**
 * Formats a clean Vietnamese Zalo message containing student login credentials
 * for 1-click sharing into the class Zalo group.
 */
export function formatZaloAccountCards(
  className: string,
  loginUrl: string,
  students: ProvisionedStudentCard[]
): string {
  const header = [
    `🎓 THẺ TÀI KHOẢN HỌC SINH — LỚP ${className.toUpperCase()}`,
    `🔗 Link đăng nhập: ${loginUrl}`,
    `(Chọn tab "Học sinh", nhập Tên đăng nhập & Mật khẩu tạm bên dưới)`,
    `--------------------------------`,
  ];

  const rows = students.map(
    (s, index) =>
      `${index + 1}. ${s.fullName}\n   • Tài khoản: ${s.username}\n   • Mật khẩu tạm: ${s.temporaryPassword}`
  );

  const footer = [
    `--------------------------------`,
    `⚠️ Các em đổi mật khẩu ngay sau lần đăng nhập đầu tiên nhé!`,
  ];

  return [...header, ...rows, ...footer].join("\n");
}
