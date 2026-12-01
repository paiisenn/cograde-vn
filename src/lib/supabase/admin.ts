import "server-only";

import { createClient as createSupabaseAdmin, type SupabaseClient } from "@supabase/supabase-js";
import {
  getSanitizedSupabaseUrl,
  getSupabaseSecretKey,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/config-check";

let adminClientInstance: SupabaseClient | null = null;

export function createAdminSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  if (!adminClientInstance) {
    adminClientInstance = createSupabaseAdmin(
      getSanitizedSupabaseUrl(),
      getSupabaseSecretKey(),
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
  }

  return adminClientInstance;
}

export async function deductTeacherCreditAtomic(
  teacherId: string
): Promise<{ ok: boolean; remaining: number }> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { ok: false, remaining: -1 };
  }

  const { data, error } = await admin.rpc("deduct_teacher_credit_atomic", {
    p_teacher_id: teacherId,
  });

  if (error || typeof data !== "number" || data < 0) {
    return { ok: false, remaining: -1 };
  }

  return { ok: true, remaining: data };
}

export async function createClassWithQuotaCheck(params: {
  teacherId: string;
  name: string;
  targetBand?: number | null;
  description?: string | null;
}): Promise<{
  ok: boolean;
  code?: string;
  activeCount?: number;
  limit?: number;
  classData?: Record<string, unknown>;
}> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { ok: false, code: "DB_NOT_CONFIGURED" };
  }

  const { data, error } = await admin.rpc("create_class_with_quota_check", {
    p_teacher_id: params.teacherId,
    p_name: params.name,
    p_target_band: params.targetBand ?? null,
    p_description: params.description ?? null,
  });

  if (error || !data || typeof data !== "object") {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  const result = data as Record<string, unknown>;
  if (result.ok === true) {
    return {
      ok: true,
      classData: result.class as Record<string, unknown>,
    };
  }

  return {
    ok: false,
    code: typeof result.code === "string" ? result.code : "INTERNAL_ERROR",
    activeCount:
      typeof result.activeCount === "number" ? result.activeCount : undefined,
    limit: typeof result.limit === "number" ? result.limit : undefined,
  };
}

export async function processSepayWebhookAtomic(params: {
  bankTxId: string;
  paymentCode: string;
  amountVnd: number;
  rawPayload: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { ok: false, code: "DB_NOT_CONFIGURED" };
  }

  const { data, error } = await admin.rpc("process_sepay_webhook_atomic", {
    p_bank_tx_id: params.bankTxId,
    p_payment_code: params.paymentCode,
    p_amount_vnd: params.amountVnd,
    p_raw_payload: params.rawPayload,
  });

  if (error || !data || typeof data !== "object") {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  return data as Record<string, unknown>;
}
