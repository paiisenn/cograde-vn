import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import {
  BillingWorkspace,
  type PaymentHistoryItem,
} from "@/components/billing/BillingWorkspace";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

export default async function TeacherBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const { user, role } = await getAuthenticatedUser();

  if (!user) {
    redirect("/login?redirect=/dashboard/billing");
  }
  if (role === "student") {
    redirect("/student/dashboard");
  }

  let creditsRemaining = 15;
  let planTier = "free";
  let planExpiresAt: string | null = null;
  let paymentCode = "CG00000000";
  let transactions: PaymentHistoryItem[] = [];

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const [{ data: teacher }, { data: txs }] = await Promise.all([
      supabase
        .from("teachers")
        .select("credits_remaining, plan_tier, plan_expires_at, payment_code")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("payment_transactions")
        .select(
          "id, bank_transaction_id, amount_vnd, package_type, credits_granted, created_at"
        )
        .eq("teacher_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    if (teacher) {
      creditsRemaining = Number(teacher.credits_remaining ?? 15);
      planTier = String(teacher.plan_tier ?? "free");
      planExpiresAt = teacher.plan_expires_at
        ? String(teacher.plan_expires_at)
        : null;
      paymentCode = String(teacher.payment_code ?? "CG00000000");
    }

    transactions = (txs ?? []).map((tx) => ({
      id: String(tx.id),
      bank_transaction_id: String(tx.bank_transaction_id),
      amount_vnd: Number(tx.amount_vnd),
      package_type: String(tx.package_type),
      credits_granted: Number(tx.credits_granted),
      created_at: String(tx.created_at),
    }));
  }

  const isDemoBilling =
    !(process.env.VIETQR_ACCOUNT_NO || process.env.NEXT_PUBLIC_VIETQR_ACCOUNT_NUMBER) ||
    !process.env.SEPAY_WEBHOOK_SECRET;

  const bankInfo = {
    bankBin:
      process.env.VIETQR_BANK_BIN ||
      process.env.NEXT_PUBLIC_VIETQR_BANK_BIN ||
      "970422",
    bankName:
      process.env.VIETQR_BANK_NAME ||
      process.env.NEXT_PUBLIC_VIETQR_BANK_NAME ||
      "MB Bank",
    accountNumber:
      process.env.VIETQR_ACCOUNT_NO ||
      process.env.NEXT_PUBLIC_VIETQR_ACCOUNT_NUMBER ||
      "0123456789",
    accountName:
      process.env.VIETQR_ACCOUNT_NAME ||
      process.env.NEXT_PUBLIC_VIETQR_ACCOUNT_NAME ||
      "COGRADE VIETNAM",
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <BillingWorkspace
          creditsRemaining={creditsRemaining}
          planTier={planTier}
          planExpiresAt={planExpiresAt}
          paymentCode={paymentCode}
          initialPlan={plan}
          bankInfo={bankInfo}
          transactions={transactions}
          isDemoBilling={isDemoBilling}
        />
      </main>
    </div>
  );
}
