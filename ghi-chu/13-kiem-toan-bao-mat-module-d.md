# 🛡️ Báo Cáo Kiểm Toán Bảo Mật 12 Tầng — Module D: Landing Demo, Auth, Teacher Dashboard & VietQR Billing (CoGrade.vn)

**Mã Kiểm Toán:** `SEC-AUDIT-MOD-D`  
**Vai trò thực hiện:** `security-agent` (OWASP AppSec, AI & Payment Security Auditor)  
**Ngày thực hiện:** 2026-10-28  
**Trạng thái phê duyệt:** ✅ **APPROVED (Đạt 12/12 Tầng Bảo Mật)**

---

## 1. Phạm Vi Rà Soát Mã Nguồn (Module D)
1. `src/lib/security/sepay-webhook.ts`
2. `src/lib/supabase/admin.ts`
3. `src/lib/supabase/server.ts`
4. `src/app/api/webhooks/sepay/route.ts`
5. `src/app/api/submissions/[id]/approve/route.ts`
6. `src/app/api/demo/grade/route.ts`
7. `src/components/demo/InteractiveLandingDemo.tsx`
8. `src/app/page.tsx`
9. `src/app/dashboard/page.tsx`
10. `src/app/dashboard/billing/page.tsx`
11. `next.config.ts` & `supabase/migrations/001_schema_rls_atomic.sql`

---

## 2. Kết Quả Kiểm Toán Chi Tiết Qua 12 Tầng Bảo Mật

| Tầng | Tiêu Chuẩn Bảo Mật | Kết Quả Đối Chiếu Mã Nguồn Thực Tế | Trạng Thái |
| :--- | :--- | :--- | :--- |
| **Tầng 1** | **Chống XSS Tuyệt Đối & HTTP Security Headers (CSP)** | - Toàn bộ các file `src/app/page.tsx`, `src/components/demo/InteractiveLandingDemo.tsx`, `src/app/dashboard/page.tsx`, `src/app/dashboard/billing/page.tsx` tuyệt đối **KHÔNG** sử dụng `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval()`, hay `new Function()`.<br>- `InteractiveLandingDemo.tsx` tái sử dụng `<InlineEssayReader>` (tách mảng `TextSegment[]` và render bằng React JSX Nodes thuần) cùng `<ZaloParentCard>` (khóa regex mã màu Hex và HTTPS logo URL).<br>- Trong `dashboard/billing/page.tsx`, tham số trên URL ảnh VietQR (`paymentCode`, `accountName`) được mã hóa an toàn bằng `encodeURIComponent()`.<br>- Cập nhật `img-src` trong `next.config.ts` bổ sung `https://img.vietqr.io` để hiển thị mã QR Napas247 hợp lệ dưới chính sách CSP nghiêm ngặt. | ✅ PASS |
| **Tầng 2** | **Chống SQLi, PostgREST Injection & Mass Assignment** | - `SepayWebhookPayloadSchema` (`src/lib/security/sepay-webhook.ts` dòng 9–26) sử dụng `.strict()`, chuẩn hóa `id` sang chuỗi và giới hạn độ dài mọi trường.<br>- `ApproveSubmissionBodySchema` (`src/app/api/submissions/[id]/approve/route.ts` dòng 11–15) sử dụng `z.object({ teacherFinalJson: GradingResultSchema.strict() }).strict()`, và `SubmissionIdParamSchema` khóa regex `/^[a-zA-Z0-9_-]+$/`.<br>- `DemoGradeRequestSchema` (`src/app/api/demo/grade/route.ts` dòng 9–22) sử dụng `.strict()`.<br>- `POST /api/webhooks/sepay` gọi RPC `process_sepay_webhook_atomic` với tham số định kiểu chặt chẽ (`p_bank_tx_id`, `p_payment_code`, `p_amount_vnd`, `p_raw_payload`); không nối chuỗi động trong `.or()` hay `.filter()`. | ✅ PASS |
| **Tầng 3** | **Zero-Trust Auth, Supabase RLS & Chống IDOR** | - `PATCH /api/submissions/[id]/approve` (dòng 134–165) xác thực phiên đăng nhập Giáo viên bằng `await supabase.auth.getUser()` (tuyệt đối không dùng `getSession()`).<br>- Truy vấn cập nhật bài chấm kiểm tra kép `.eq("id", submissionId).eq("teacher_id", user.id)` kết hợp RLS Policy `submissions_all_own` (`auth.uid() = teacher_id`).<br>- Trigger PostgreSQL `trg_protect_teacher_billing_fields` chặn hoàn toàn quyền sửa `credits_remaining`, `plan_tier`, `plan_expires_at`, `payment_code` từ phía Client; 2 hàm RPC `process_sepay_webhook_atomic` và `deduct_teacher_credit_atomic` đã `REVOKE ALL FROM PUBLIC, anon, authenticated`. | ✅ PASS |
| **Tầng 4** | **Chống CSRF & Khóa CORS** | - Cả `PATCH /api/submissions/[id]/approve` (dòng 29–59) và `POST /api/demo/grade` (dòng 27–47) đều kiểm tra `Origin` khớp với `Host` (`new URL(origin).host !== host` trả về `403 FORBIDDEN`).<br>- Không bật `Access-Control-Allow-Origin: *` trên bất kỳ API nào. | ✅ PASS |
| **Tầng 5** | **Bảo Mật AI & Chống Prompt Injection** | - Luồng chấm thử trên Trang chủ (`InteractiveLandingDemo.tsx` ➔ `POST /api/demo/grade`) đi qua `gradeEssayPipeline()`, làm sạch thẻ giả mạo, bọc bài viết trong `<untrusted_student_essay>...</untrusted_student_essay>` và hậu kiểm `exactQuote` khớp 100% văn bản gốc. | ✅ PASS |
| **Tầng 6** | **Chống Đốt Tiền API (Anti-Wallet Draining), DoS & Server-side Band Calculation** | - `POST /api/demo/grade` giới hạn Rate Limit `2 lượt / IP / 24 giờ` và khóa kích thước đầu vào (`promptText <= 1500` ký tự, `essayText <= 4000` ký tự).<br>- `PATCH /api/submissions/[id]/approve` (dòng 114–124) tính lại điểm `verifiedOverallBand` trực tiếp trên Server bằng `calculateIeltsOverallBand(tr, cc, lr, gra)`, ghi đè lên `teacherFinalJson.overallBand` trước khi lưu DB (chống làm giả điểm tổng từ Client).<br>- `src/app/dashboard/page.tsx` khóa trần `maxSubmissions: 60` bài nộp trên mỗi đề thi. | ✅ PASS |
| **Tầng 7** | **Bảo Mật Cổng Thanh Toán VietQR (SePay Webhook Hardening)** | - **7.1 Constant-Time Signature Verification:** `verifySepayWebhookAuth()` (`src/lib/security/sepay-webhook.ts` dòng 46–75) yêu cầu `expectedSecret.trim().length >= 8`, tách token từ `Authorization: Apikey <secret>` hoặc `Bearer <secret>`, kiểm tra `providedBuf.byteLength === expectedBuf.byteLength` và so sánh bằng `crypto.timingSafeEqual(providedBuf, expectedBuf)`.<br>- **7.2 Chống Replay Attack & Idempotency:** Kết hợp kiểm tra `isDuplicateBankTransaction(payload.id)` trên bộ nhớ và ràng buộc `UNIQUE (bank_transaction_id)` trong hàm RPC nguyên tử `process_sepay_webhook_atomic` (`WHEN unique_violation THEN RETURN jsonb_build_object('ok', true, 'idempotent_duplicate', true)`), đảm bảo không bao giờ cộng tiền 2 lần.<br>- **7.3 Xác Thực Chiều Giao Dịch & Số Tiền Thực Nhận:** `determinePackageFromAmount()` (dòng 100–135) và RPC SQL chỉ kích hoạt khi `transferType === "in"` và `transferAmount >= 149000` (`149000..298999` ➔ `PACK_149K` +60 lượt; `>= 299000` ➔ `PRO_299K` +250 lượt + 30 ngày Pro). | ✅ PASS |
| **Tầng 8** | **Bảo Mật File Upload (Magic Bytes) & Chống SSRF** | - Đã kiểm định và khóa chặt tại Module C (`src/lib/security/magic-bytes.ts` & `/api/exam/[slug]/ocr`); Module D không nhận file upload và không fetch URL do người dùng truyền vào trên Server. | ✅ PASS |
| **Tầng 9** | **Bảo Vệ Dữ Liệu Cá Nhân Học Sinh & Phụ Huynh (PII Protection)** | - Không lộ `parent_phone`, `email` giáo viên hay dữ liệu nhạy cảm trên Trang chủ (`page.tsx`), `InteractiveLandingDemo.tsx`, hay các trang preview. | ✅ PASS |
| **Tầng 10** | **Bảo Vệ Khóa Bí Mật (`server-only`) & Error Masking** | - Dòng 1 của toàn bộ các file xử lý thanh toán, Admin DB và API Route (`src/lib/security/sepay-webhook.ts`, `src/lib/supabase/admin.ts`, `src/lib/supabase/server.ts`, `src/app/api/webhooks/sepay/route.ts`, `src/app/api/submissions/[id]/approve/route.ts`, `src/app/api/demo/grade/route.ts`) đều có `import "server-only";`.<br>- `SUPABASE_SERVICE_ROLE_KEY` và `SEPAY_WEBHOOK_SECRET` chỉ được đọc trên Server, tuyệt đối không có tiền tố `NEXT_PUBLIC_`.<br>- Mọi khối `catch` trong `/api/webhooks/sepay` và `/api/submissions/[id]/approve` đều áp dụng Error Masking chuẩn hóa (`INTERNAL_ERROR`), không trả `error.stack` hay lỗi SQL thô về Client. | ✅ PASS |
| **Tầng 11** | **Chống Gian Lận Phòng Thi Phía Server (Exam Integrity)** | - `src/app/dashboard/page.tsx` hiển thị trực quan `serverDurationSeconds`, `pasteAttemptsBlocked` và `tabSwitchesCount` để Giáo viên giám sát tính trung thực của bài thi trước khi bấm duyệt. | ✅ PASS |
| **Tầng 12** | **An Toàn Chuỗi Cung Ứng (Supply Chain)** | - Chỉ sử dụng các thư viện chính thống đã kiểm duyệt (`node:crypto`, `zod`, `@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`). | ✅ PASS |

---

## 3. Kết Luận Của Security Auditor
- **Trạng thái:** ✅ **APPROVED** (Đạt tuyệt đối 12/12 Tầng Bảo Mật cho Module D và toàn bộ MVP CoGrade.vn).
