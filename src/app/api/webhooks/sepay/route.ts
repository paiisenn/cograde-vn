import "server-only";

import { NextResponse } from "next/server";
import {
  SepayWebhookPayloadSchema,
  determinePackageFromAmount,
  extractPaymentCode,
  verifySepayWebhookAuth,
} from "@/lib/security/sepay-webhook";
import { processSepayWebhookAtomic } from "@/lib/supabase/admin";

/**
 * POST /api/webhooks/sepay
 * Security Layer 7 (Idempotent Atomic Billing Webhook):
 * - Authenticates via `Authorization: Apikey|Bearer <SEPAY_WEBHOOK_SECRET>` (timingSafeEqual)
 * - Validates payload with Zod `.strict()` (allows `description: null`)
 * - Verifies `transferType === "in"` and destination `accountNumber` (when configured)
 * - Calls `process_sepay_webhook_atomic` RPC (UNIQUE `bank_transaction_id` prevents Replay Attacks)
 * - Returns HTTP 503/500 on transient DB errors so SePay retries; returns HTTP 200 on idempotent/ignored outcomes
 */
export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const expectedSecret = process.env.SEPAY_WEBHOOK_SECRET;

  if (!verifySepayWebhookAuth(authHeader, expectedSecret)) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED" } },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "INVALID_JSON" } },
      { status: 400 }
    );
  }

  const parsed = SepayWebhookPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR" } },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  if (payload.transferType !== "in") {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "NOT_INCOMING_TRANSFER",
    });
  }

  // Verify destination accountNumber if configured on server
  const configuredAccount = (
    process.env.VIETQR_ACCOUNT_NO ||
    process.env.NEXT_PUBLIC_VIETQR_ACCOUNT_NUMBER ||
    ""
  ).trim();
  if (
    configuredAccount &&
    payload.accountNumber &&
    payload.accountNumber.trim() !== configuredAccount
  ) {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "ACCOUNT_NUMBER_MISMATCH",
    });
  }

  const paymentCode =
    extractPaymentCode(payload.content) ||
    extractPaymentCode(payload.code) ||
    extractPaymentCode(payload.description);

  if (!paymentCode) {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "MISSING_PAYMENT_CODE",
    });
  }

  const pkg = determinePackageFromAmount(payload.transferAmount);
  if (!pkg) {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "INSUFFICIENT_AMOUNT",
    });
  }

  const rpcResult = await processSepayWebhookAtomic({
    bankTxId: String(payload.id),
    paymentCode,
    amountVnd: Math.round(payload.transferAmount),
    rawPayload: payload as unknown as Record<string, unknown>,
  });

  // Never swallow DB infrastructure errors with HTTP 200 — allow SePay to retry!
  if (
    rpcResult.ok === false &&
    (rpcResult.code === "DB_NOT_CONFIGURED" ||
      rpcResult.code === "INTERNAL_ERROR")
  ) {
    return NextResponse.json(
      { ok: false, error: { code: rpcResult.code } },
      { status: 503 }
    );
  }

  return NextResponse.json({
    ok: true,
    result: rpcResult,
  });
}
