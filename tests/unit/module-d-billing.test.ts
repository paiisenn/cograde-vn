import test from "node:test";
import assert from "node:assert/strict";
import {
  SepayWebhookPayloadSchema,
  determinePackageFromAmount,
  extractPaymentCode,
  verifySepayWebhookAuth,
} from "../../src/lib/security/sepay-helpers";
import { buildVietQrImageUrl } from "../../src/lib/billing/vietqr";

test("Module D Billing #1: verifySepayWebhookAuth validates Apikey/Bearer in constant time & min secret length", () => {
  assert.equal(verifySepayWebhookAuth("Apikey secret_12345", "secret_12345"), true);
  assert.equal(verifySepayWebhookAuth("apikey secret_12345", "secret_12345"), true);
  assert.equal(verifySepayWebhookAuth("Bearer secret_12345", "secret_12345"), true);
  assert.equal(verifySepayWebhookAuth("Basic secret_12345", "secret_12345"), false);
  assert.equal(verifySepayWebhookAuth("Apikey short", "short"), false);
  assert.equal(verifySepayWebhookAuth("Apikey wrong", "secret_12345"), false);
  assert.equal(verifySepayWebhookAuth(null, "secret_12345"), false);
  assert.equal(verifySepayWebhookAuth("Apikey secret_12345", ""), false);
});

test("Module D Billing #2: extractPaymentCode parses CG[A-F0-9]{8} from noisy bank memos", () => {
  assert.equal(extractPaymentCode("MBVCB.123456.CG9A1B2C3D.CT tu 0123"), "CG9A1B2C3D");
  assert.equal(extractPaymentCode("chuyen khoan cgdeadbeef goi pro"), "CGDEADBEEF");
  assert.equal(extractPaymentCode("chuyen tien an trua"), null);
  assert.equal(extractPaymentCode("CG1234"), null);
});

test("Module D Billing #3: determinePackageFromAmount maps 99K / 149K / 299K accurately", () => {
  assert.equal(determinePackageFromAmount(50000), null);
  assert.equal(determinePackageFromAmount(99000)?.packageType, "CLASS_PLUS_99K");
  assert.equal(determinePackageFromAmount(149000)?.packageType, "PACK_149K");
  assert.equal(determinePackageFromAmount(149000)?.creditsGranted, 60);
  assert.equal(determinePackageFromAmount(299000)?.packageType, "PRO_299K");
  assert.equal(determinePackageFromAmount(299000)?.creditsGranted, 250);
});

test("Module D Billing #4: SepayWebhookPayloadSchema accepts description: null, rejects extra fields & builds VietQR URL", () => {
  const validWithNullDesc = SepayWebhookPayloadSchema.safeParse({
    id: 987654,
    transferType: "in",
    transferAmount: 149000,
    content: "CG1A2B3C4D",
    description: null,
  });
  assert.equal(validWithNullDesc.success, true);

  const extraField = SepayWebhookPayloadSchema.safeParse({
    id: 987654,
    transferType: "in",
    transferAmount: 149000,
    content: "CG1A2B3C4D",
    injectedField: "hack",
  });
  assert.equal(extraField.success, false);

  const qr = buildVietQrImageUrl({
    bankBin: "970422",
    accountNumber: "0123456789",
    accountName: "COGRADE VIETNAM",
    amountVnd: 149000,
    paymentCode: "CG1A2B3C4D",
  });
  assert.match(qr, /^https:\/\/img\.vietqr\.io\/image\/970422-0123456789-compact2\.png\?/);
  assert.match(qr, /amount=149000/);
  assert.match(qr, /addInfo=CG1A2B3C4D/);
});
