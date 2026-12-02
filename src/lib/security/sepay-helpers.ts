import { timingSafeEqual } from "crypto";
import { z } from "zod";

export type BillingPackageType =
  | "CLASS_PLUS_99K"
  | "PACK_149K"
  | "PRO_299K";

export interface PackageResolution {
  packageType: BillingPackageType;
  creditsGranted: number;
  labelVi: string;
}

export const SepayWebhookPayloadSchema = z
  .object({
    id: z.union([z.number().int().positive(), z.string().min(1)]),
    gateway: z.string().max(64).nullable().optional(),
    transactionDate: z.string().max(64).nullable().optional(),
    accountNumber: z.string().max(64).nullable().optional(),
    subAccount: z.string().nullable().optional(),
    transferType: z.enum(["in", "out"]),
    transferAmount: z.number().nonnegative(),
    accumulated: z.number().nullable().optional(),
    code: z.string().nullable().optional(),
    content: z.string().max(1000).default(""),
    referenceCode: z.string().max(128).nullable().optional(),
    description: z.string().max(1000).nullable().optional(),
  })
  .strict();

export type SepayWebhookPayload = z.infer<typeof SepayWebhookPayloadSchema>;

/**
 * Security Layer 7 (SePay Webhook Auth):
 * Verifies `Authorization: Apikey <secret>` or `Bearer <secret>` using constant-time
 * `timingSafeEqual` and requires a non-trivial secret (>= 8 chars).
 */
export function verifySepayWebhookAuth(
  authorizationHeader: string | null | undefined,
  expectedSecret: string | null | undefined
): boolean {
  if (!authorizationHeader || !expectedSecret) {
    return false;
  }

  const trimmedSecret = expectedSecret.trim();
  if (trimmedSecret.length < 8) {
    return false;
  }

  const match = authorizationHeader.trim().match(/^(?:Apikey|Bearer)\s+(.+)$/i);
  if (!match || !match[1]) {
    return false;
  }

  const provided = match[1].trim();
  const providedBuf = Buffer.from(provided, "utf8");
  const expectedBuf = Buffer.from(trimmedSecret, "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Extracts teacher payment code matching `CG[A-F0-9]{8}` (case-insensitive)
 * from bank transfer memo (`content`, `code`, or `description`).
 */
export function extractPaymentCode(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.toUpperCase().match(/\b(CG[A-F0-9]{8})\b/);
  return match?.[1] ?? null;
}

/**
 * Maps transfer amount in VND to one of the 3 V2 packages:
 * - >= 299,000đ -> PRO_299K (+250 credits, unlimited classes, white-label)
 * - >= 149,000đ -> PACK_149K (+60 credits, no expiry)
 * - >= 99,000đ  -> CLASS_PLUS_99K (unlimited classes 30 days)
 * - <  99,000đ  -> null (insufficient)
 */
export function determinePackageFromAmount(
  amountVnd: number
): PackageResolution | null {
  if (!Number.isFinite(amountVnd) || amountVnd < 99000) {
    return null;
  }
  if (amountVnd >= 299000) {
    return {
      packageType: "PRO_299K",
      creditsGranted: 250,
      labelVi: "Giáo Viên Pro (299.000đ/tháng)",
    };
  }
  if (amountVnd >= 149000) {
    return {
      packageType: "PACK_149K",
      creditsGranted: 60,
      labelVi: "Gói Nạp Lẻ AI (149.000đ)",
    };
  }
  return {
    packageType: "CLASS_PLUS_99K",
    creditsGranted: 0,
    labelVi: "Class Plus (99.000đ/tháng)",
  };
}
