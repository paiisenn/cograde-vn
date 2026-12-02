/**
 * Client-safe VietQR QuickLink URL builder (zero server secrets, zero Node crypto).
 */
export function buildVietQrImageUrl(params: {
  bankBin: string;
  accountNumber: string;
  accountName: string;
  amountVnd: number;
  paymentCode: string;
}): string {
  const bank = encodeURIComponent(params.bankBin.trim());
  const acc = encodeURIComponent(params.accountNumber.trim());
  const search = new URLSearchParams({
    amount: String(Math.round(params.amountVnd)),
    addInfo: params.paymentCode.trim().toUpperCase(),
    accountName: params.accountName.trim(),
  });
  return `https://img.vietqr.io/image/${bank}-${acc}-compact2.png?${search.toString()}`;
}
