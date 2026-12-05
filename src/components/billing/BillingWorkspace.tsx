"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  CreditCard,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buildVietQrImageUrl } from "@/lib/billing/vietqr";

interface BillingPackage {
  id: "CLASS_PLUS_99K" | "PACK_149K" | "PRO_299K";
  name: string;
  priceVnd: number;
  priceLabel: string;
  badge?: string;
  highlights: string[];
}

const PACKAGES: BillingPackage[] = [
  {
    id: "CLASS_PLUS_99K",
    name: "Class Plus",
    priceVnd: 99000,
    priceLabel: "99.000đ / tháng",
    highlights: [
      "Mở khóa Không giới hạn lớp học",
      "Tạo hàng loạt tài khoản học sinh từ Excel",
      "Phù hợp giáo viên nhiều lớp đã có lượt chấm",
    ],
  },
  {
    id: "PACK_149K",
    name: "Gói Nạp Lẻ AI",
    priceVnd: 149000,
    priceLabel: "149.000đ (không hết hạn)",
    badge: "Phổ biến",
    highlights: [
      "+60 lượt chấm AI 4 Agents chuẩn IDP/BC",
      "Lượt chấm cộng dồn, không giới hạn thời gian dùng",
      "Xuất Thẻ Báo Cáo Phụ Huynh Zalo 1080×1350",
    ],
  },
  {
    id: "PRO_299K",
    name: "Giáo Viên Pro",
    priceVnd: 299000,
    priceLabel: "299.000đ / tháng",
    badge: "Tối ưu nhất",
    highlights: [
      "+250 lượt chấm AI / tháng",
      "Không giới hạn lớp học & học sinh",
      "100% White-Label (xóa hoàn toàn logo CoGrade trên Thẻ Zalo)",
    ],
  },
];

export interface PaymentHistoryItem {
  id: string;
  bank_transaction_id: string;
  amount_vnd: number;
  package_type: string;
  credits_granted: number;
  created_at: string;
}

interface BillingWorkspaceProps {
  creditsRemaining: number;
  planTier: string;
  planExpiresAt: string | null;
  paymentCode: string;
  initialPlan?: string;
  bankInfo: {
    bankBin: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
  };
  transactions: PaymentHistoryItem[];
  isDemoBilling?: boolean;
}

export function BillingWorkspace({
  creditsRemaining,
  planTier,
  planExpiresAt,
  paymentCode,
  initialPlan,
  bankInfo,
  transactions,
  isDemoBilling = false,
}: BillingWorkspaceProps) {
  const defaultPkg =
    PACKAGES.find((p) =>
      initialPlan === "class_plus" || initialPlan === "99k"
        ? p.id === "CLASS_PLUS_99K"
        : initialPlan === "pro" || initialPlan === "299k"
          ? p.id === "PRO_299K"
          : p.id === "PACK_149K"
    ) ?? PACKAGES[1] ?? PACKAGES[0]!;

  const [selectedPkg, setSelectedPkg] = useState<BillingPackage>(defaultPkg);
  const [copiedField, setCopiedField] = useState<"stk" | "memo" | null>(null);

  const qrUrl = buildVietQrImageUrl({
    bankBin: bankInfo.bankBin,
    accountNumber: bankInfo.accountNumber,
    accountName: bankInfo.accountName,
    amountVnd: selectedPkg.priceVnd,
    paymentCode,
  });

  async function copyText(text: string, field: "stk" | "memo") {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  return (
    <div className="space-y-8">
      {isDemoBilling && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div>
            <p className="font-bold">
              CHẾ ĐỘ DEMO THANH TOÁN — CHƯA KẾT NỐI NGÂN HÀNG THẬT
            </p>
            <p className="mt-0.5 text-xs text-amber-900">
              Mã QR và số tài khoản hiển thị bên dưới đang dùng thông tin giả lập để xem trước luồng nạp gói.{" "}
              <strong>Vui lòng KHÔNG chuyển tiền thật</strong> cho đến khi hệ thống được cấu hình{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                VIETQR_ACCOUNT_NO
              </code>{" "}
              và{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                SEPAY_WEBHOOK_SECRET
              </code>.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Nạp lượt chấm &amp; Nâng cấp gói (VietQR Tự động)
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Chuyển khoản đúng nội dung{" "}
            <strong className="font-mono">{paymentCode}</strong> — hệ thống SePay tự động cộng lượt trong 5–15 giây.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="emerald">
            <Sparkles className="h-3.5 w-3.5" />
            Còn {creditsRemaining} lượt chấm
          </Badge>
          <Badge variant="secondary">
            Gói:{" "}
            {planTier === "pro"
              ? "Giáo Viên Pro"
              : planTier === "class_plus"
                ? "Class Plus"
                : "Miễn phí"}
            {planExpiresAt
              ? ` (HSD: ${new Date(planExpiresAt).toLocaleDateString("vi-VN")})`
              : ""}
          </Badge>
        </div>
      </div>

      {/* 3 Package Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {PACKAGES.map((pkg) => {
          const isSelected = pkg.id === selectedPkg.id;
          return (
            <button
              key={pkg.id}
              type="button"
              onClick={() => setSelectedPkg(pkg)}
              className={`flex flex-col justify-between rounded-lg border p-5 text-left transition-all ${
                isSelected
                  ? "border-2 border-[var(--brand-primary)] bg-[var(--bg-surface)] shadow-sm"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold text-[var(--ink-primary)]">
                    {pkg.name}
                  </span>
                  {pkg.badge && <Badge variant="emerald">{pkg.badge}</Badge>}
                </div>
                <p className="tabular-score mt-2 text-2xl font-bold text-[var(--ink-primary)]">
                  {pkg.priceLabel}
                </p>
                <ul className="mt-4 space-y-2 text-xs text-[var(--ink-secondary)]">
                  {pkg.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-3 border-t border-[var(--border-hairline)] text-xs font-semibold text-[var(--brand-primary)]">
                {isSelected ? "✓ Đang chọn gói này" : "Chọn gói để tạo mã QR"}
              </div>
            </button>
          );
        })}
      </div>

      {/* Dynamic VietQR Payment Box */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4" />
              Quét mã VietQR — {selectedPkg.name}
            </CardTitle>
            <CardDescription>
              Mở app Ngân hàng / MoMo / ZaloPay và quét mã bên dưới.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrUrl}
              alt={`Mã VietQR thanh toán ${selectedPkg.name}`}
              className="h-56 w-56 rounded-lg border border-[var(--border-hairline)] bg-white object-contain p-2 sm:h-64 sm:w-64"
            />
            <p className="mt-3 text-xs text-[var(--ink-muted)]">
              Số tiền:{" "}
              <strong className="text-[var(--ink-primary)]">
                {selectedPkg.priceVnd.toLocaleString("vi-VN")}đ
              </strong>
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Thông tin chuyển khoản thủ công
            </CardTitle>
            <CardDescription>
              Giữ nguyên chính xác mã nội dung để Webhook SePay cộng lượt tự động.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 text-sm sm:p-4">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                <span className="text-xs text-[var(--ink-secondary)] sm:text-sm">Ngân hàng</span>
                <span className="font-semibold text-[var(--ink-primary)]">
                  {bankInfo.bankName}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                <span className="text-xs text-[var(--ink-secondary)] sm:text-sm">Chủ tài khoản</span>
                <span className="font-semibold text-[var(--ink-primary)]">
                  {bankInfo.accountName}
                </span>
              </div>
              <div className="flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-2.5 sm:flex-row sm:items-center sm:justify-between sm:border-t-0 sm:pt-0">
                <span className="text-xs text-[var(--ink-secondary)] sm:text-sm">Số tài khoản</span>
                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  <span className="font-mono font-bold text-[var(--ink-primary)]">
                    {bankInfo.accountNumber}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyText(bankInfo.accountNumber, "stk")}
                  >
                    {copiedField === "stk" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedField === "stk" ? "Đã copy" : "Copy STK"}
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-2.5 sm:flex-row sm:items-center sm:justify-between sm:border-t-0 sm:pt-0">
                <span className="text-xs text-[var(--ink-secondary)] sm:text-sm">Nội dung CK *</span>
                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-mono font-bold text-amber-950">
                    {paymentCode}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => copyText(paymentCode, "memo")}
                  >
                    {copiedField === "memo" ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedField === "memo" ? "Đã copy" : "Copy Nội dung"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Transaction History */}
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                Lịch sử giao dịch gần đây ({transactions.length})
              </h3>
              {transactions.length === 0 ? (
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  Chưa có giao dịch chuyển khoản nào được ghi nhận.
                </p>
              ) : (
                <div className="mt-2 divide-y divide-[var(--border-hairline)] rounded-md border border-[var(--border-hairline)] text-xs">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-[var(--ink-primary)]">
                          {tx.package_type} (+{tx.credits_granted} lượt)
                        </p>
                        <p className="text-[var(--ink-muted)]">
                          {new Date(tx.created_at).toLocaleString("vi-VN")}
                        </p>
                      </div>
                      <span className="tabular-score font-bold text-emerald-700">
                        {tx.amount_vnd.toLocaleString("vi-VN")}đ
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
