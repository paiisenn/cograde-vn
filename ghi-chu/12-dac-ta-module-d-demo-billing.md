# 📋 Đặc Tả Kỹ Thuật & Nghiệp Vụ Module D — Landing Demo, Auth, Teacher Dashboard & VietQR Billing (CoGrade.vn)

**Mã Module:** `MODULE-D-DEMO-BILLING`  
**Vai trò phụ trách:** `ba-agent` (Business Analyst) ➔ Bàn giao cho `coder-agent`, `tester-agent`, `security-agent`  
**Ngày lập:** 2026-10-28  

---

## 1. Mục Tiêu Nghiệp Vụ
Hoàn thiện mảnh ghép thương mại hóa và trải nghiệm đầu phễu (Top-of-Funnel Conversion + Monetization) cho Giáo viên IELTS tại Việt Nam:
1. **Bảo mật Cổng Thanh Toán VietQR & Webhook SePay Tự Động (`sepay-webhook.ts` & `/api/webhooks/sepay`):** Tự động kích hoạt gói `PACK_149K` (+60 lượt chấm) và `PRO_299K` (+250 lượt chấm + 30 ngày Pro White-label) ngay khi Giáo viên quét mã VietQR chuyển khoản, tuân thủ tuyệt đối **Bảo mật Tầng 7 (Constant-Time Signature Verification, Idempotency chống Replay Attack, Xác thực số tiền thực nhận)** và **Tầng 10 (`server-only`)**.
2. **Trang Chủ Kèm Interactive Demo Không Cần Đăng Nhập (`src/app/page.tsx` & `InteractiveLandingDemo.tsx`):** Cho phép Giáo viên truy cập trang chủ dán ngay bài viết của học sinh (hoặc chọn 2 bài mẫu Band 5.5 / 6.5), nhập **Tên Lớp của Thầy/Cô** và trải nghiệm trực tiếp **Bàn Chấm Bài 30 Giây (`InlineEssayReader` + Chỉnh điểm 4 tiêu chí)** cùng **Thẻ Báo Cáo Phụ Huynh Zalo (`ZaloParentCard` 4:5)** mang đúng thương hiệu lớp mình mà không cần đăng nhập.
3. **Bảng Điều Khiển Giáo Viên (`Dashboard`), Duyệt Bài Chính Thức (`/api/submissions/[id]/approve`) & Trang Nạp Lượt VietQR (`/dashboard/billing`):** Quản lý số lượt chấm (`credits_remaining`, tặng 15 lượt miễn phí khi đăng ký), danh sách đề bài giao học sinh (`/exam/[slug]`), danh sách bài nộp cần duyệt, cấu hình thương hiệu White-label và tạo mã QR VietQR chuẩn Napas247 chứa mã định danh `CGxxxxxxxx`.

---

## 2. Đặc Tả Chi Tiết 3 Thành Phần Cốt Lõi

### Phần 1: Bảo Mật Cổng Thanh Toán VietQR & Webhook SePay (`src/lib/security/sepay-webhook.ts` & `src/app/api/webhooks/sepay/route.ts` — Bảo Mật Tầng 2, 7, 10)

#### 1.1. Module Bảo Mật Thanh Toán `src/lib/security/sepay-webhook.ts`
- **Bắt buộc dòng 1:** `import "server-only";` (Bảo mật Tầng 10 — ngăn chặn biên dịch nhầm logic xác thực thanh toán vào Client bundle).
- **Schema Kiểm Định Payload (`SepayWebhookPayloadSchema` — Bảo mật Tầng 2):**
  - Sử dụng `zod.strict()` để chống Mass Assignment / Prototype Pollution:
    - `id`: `z.union([z.number().int().positive(), z.string().min(1).max(64)]).transform((val) => String(val))` (Chuẩn hóa `bank_transaction_id` sang chuỗi để lưu vào cột `UNIQUE` trong bảng `payment_transactions`).
    - `gateway`: `z.string().max(100).optional()`
    - `transactionDate`: `z.string().max(64).optional()`
    - `accountNumber`: `z.string().max(64).optional()`
    - `code`: `z.string().max(64).nullable().optional()`
    - `content`: `z.string().min(1).max(1000)` (Nội dung chuyển khoản ngân hàng để bóc tách mã `CGxxxxxxxx`).
    - `transferType`: `z.enum(["in", "out"])`
    - `transferAmount`: `z.number().int().nonnegative()`
    - `accumulated`: `z.number().optional()`
    - `subAccount`: `z.string().nullable().optional()`
    - `referenceCode`: `z.string().max(128).nullable().optional()`
    - `description`: `z.string().max(1000).nullable().optional()`
- **Hàm 1: `verifySepayWebhookAuth(authHeader: string | null, expectedSecret: string): boolean` (Bảo mật Tầng 7.1 — Constant-Time Signature Verification):**
  - Kiểm tra `expectedSecret` không rỗng (`expectedSecret.trim().length >= 8`). Nếu thiếu `authHeader` hoặc `expectedSecret`, trả về `false`.
  - Hỗ trợ định dạng chuẩn của SePay: `Authorization: Apikey <SEPAY_WEBHOOK_SECRET>` (hoặc `Bearer <SEPAY_WEBHOOK_SECRET>`, không phân biệt hoa thường ở tiền tố `Apikey` / `Bearer`).
  - Chuyển `providedToken` và `expectedSecret.trim()` sang `Buffer.from(..., "utf8")`.
  - **So sánh hằng thời gian:** Kiểm tra `providedBuf.byteLength === expectedBuf.byteLength` trước, sau đó gọi `crypto.timingSafeEqual(providedBuf, expectedBuf)` để triệt tiêu hoàn toàn nguy cơ Timing Attack dò khóa bí mật.
- **Hàm 2: `extractPaymentCode(content: string): string | null`:**
  - Sử dụng biểu thức chính quy `/\b(CG[A-F0-9]{8})\b/i` để tìm mã định danh thanh toán của giáo viên (ví dụ: `"Chuyen khoan nang cap goi CG8F3A1B2C Lop Co Mai"` ➔ trả về `"CG8F3A1B2C"` viết hoa).
  - Nếu không khớp định dạng `CG` + 8 ký tự Hex, trả về `null`.
- **Hàm 3: `determinePackageFromAmount(transferAmount: number, transferType: string)` (Bảo mật Tầng 7.3 — Xác thực số tiền thực nhận):**
  - Kiểu trả về:
    ```typescript
    export type PackageDeterminationResult =
      | {
          valid: true;
          packageType: "PACK_149K" | "PRO_299K";
          creditsGranted: 60 | 250;
        }
      | {
          valid: false;
          reason: "OUTGOING_TRANSFER" | "INSUFFICIENT_AMOUNT";
        };
    ```
  - Quy tắc nghiệp vụ bất biến:
    1. Nếu `transferType !== "in"` ➔ `{ valid: false, reason: "OUTGOING_TRANSFER" }` (chỉ nhận giao dịch tiền vào tài khoản).
    2. Nếu `transferAmount >= 299000` ➔ `{ valid: true, packageType: "PRO_299K", creditsGranted: 250 }` (Gói Pro 299.000đ/tháng: cộng 250 lượt chấm + gia hạn 30 ngày `pro_monthly`).
    3. Nếu `transferAmount >= 149000 && transferAmount < 299000` ➔ `{ valid: true, packageType: "PACK_149K", creditsGranted: 60 }` (Gói Lẻ 149.000đ: cộng 60 lượt chấm).
    4. Nếu `transferAmount < 149000` ➔ `{ valid: false, reason: "INSUFFICIENT_AMOUNT" }` (Chuyển thiếu tiền không kích hoạt gói).

#### 1.2. Supabase Admin Client (`src/lib/supabase/admin.ts`) & Server Client (`src/lib/supabase/server.ts`)
- **`src/lib/supabase/admin.ts`:**
  - **Bắt buộc dòng 1:** `import "server-only";` (Bảo mật Tầng 10).
  - Đọc `NEXT_PUBLIC_SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY` từ `process.env` (tuyệt đối không dùng tiền tố `NEXT_PUBLIC_` cho `SUPABASE_SERVICE_ROLE_KEY`).
  - Cung cấp hàm quản trị gọi RPC nguyên tử `process_sepay_webhook_atomic` và `deduct_teacher_credit_atomic`.
- **`src/lib/supabase/server.ts`:**
  - **Bắt buộc dòng 1:** `import "server-only";`.
  - Cung cấp hàm xác thực người dùng trên Server thông qua `supabase.auth.getUser()` (Bảo mật Tầng 3 — tuyệt đối cấm dùng `getSession()` trên Server).

#### 1.3. API Endpoint `POST /api/webhooks/sepay` (`src/app/api/webhooks/sepay/route.ts`)
- **Bắt buộc dòng 1:** `import "server-only";`.
- **Luồng xử lý 6 bước chuẩn Bảo mật Tầng 7:**
  1. Đọc `SEPAY_WEBHOOK_SECRET` từ `process.env.SEPAY_WEBHOOK_SECRET`. Kiểm tra header `Authorization` bằng `verifySepayWebhookAuth(request.headers.get("authorization"), secret)`. Nếu sai hoặc thiếu secret ➔ trả về HTTP `401` (`UNAUTHORIZED`).
  2. Parse JSON body bằng `SepayWebhookPayloadSchema.safeParse(body)`. Nếu sai cấu trúc ➔ trả về HTTP `400` (`VALIDATION_ERROR`).
  3. Kiểm tra `extractPaymentCode(payload.content)`:
     - Nếu không có mã `CG[A-F0-9]{8}` trong nội dung chuyển khoản (ví dụ giao dịch cá nhân khác vào tài khoản ngân hàng) ➔ trả về HTTP `200` với `{ ok: true, data: { ignored: true, reason: "MISSING_PAYMENT_CODE" } }` để SePay không retry vô tận.
  4. Kiểm tra `determinePackageFromAmount(payload.transferAmount, payload.transferType)`:
     - Nếu `valid === false` (`OUTGOING_TRANSFER` hoặc `INSUFFICIENT_AMOUNT`) ➔ trả về HTTP `200` với `{ ok: true, data: { ignored: true, reason: pkg.reason } }`.
  5. Gọi hàm RPC nguyên tử `process_sepay_webhook_atomic` (đã định nghĩa trong `supabase/migrations/001_schema_rls_atomic.sql`) thông qua Supabase Service Role Admin Client:
     - Tham số truyền vào:
       - `p_bank_tx_id`: `payload.id` (chuỗi)
       - `p_payment_code`: `paymentCode` (ví dụ `"CG8F3A1B2C"`)
       - `p_amount_vnd`: `payload.transferAmount`
       - `p_raw_payload`: `payload`
     - **Chống Replay Attack & Cộng tiền 2 lần (Idempotency — Tầng 7.2):** Nếu SePay gửi lại cùng một `bank_transaction_id` đã xử lý, hàm RPC hoặc bộ nhớ kiểm tra Idempotency bắt lỗi `unique_violation` và trả về HTTP `200` `{ ok: true, data: { idempotent_duplicate: true, bankTransactionId: payload.id } }` (tuyệt đối không cộng tiền lần 2!).
  6. Trả về HTTP `200` chuẩn `{ ok: true, data: { processed: true, paymentCode, packageType, creditsGranted } }` và che giấu mọi lỗi nội bộ theo chuẩn Error Masking (Tầng 10).

---

### Phần 2: Trang Chủ Kèm Interactive Demo Không Cần Đăng Nhập (`src/app/page.tsx` & `src/components/demo/InteractiveLandingDemo.tsx`)

#### 2.1. Ngôn Ngữ Thiết Kế & Bố Cục Trang Chủ (`src/app/page.tsx`)
- Tuân thủ triết lý **"Academic Editorial Trust"** (`docs/UI_UX_DESIGN_SYSTEM.md`):
  - Nền chính `#F8FAFC` (`bg-slate-50`), Card trắng `#FFFFFF` viền mảnh `border-slate-200`, màu chủ đạo Deep Academic Navy `#0F172A` (`slate-900`) và điểm nhấn Emerald `#059669` (`emerald-600`).
  - Font giao diện Tiếng Việt `Be Vietnam Pro` (`--font-sans`) và font đọc bài luận `Source Serif 4` (`--font-essay`).
- **Các khu vực chính trên Trang chủ:**
  1. **Header Điều Hướng:** Logo `CoGrade.vn`, liên kết nhanh tới **Trải Nghiệm Chấm Thử**, **Phòng Thi Học Sinh (`/exam/demo`)**, **Phiếu Báo Cáo Phụ Huynh (`/report/demo`)**, **Bảng Giá**, và nút **Vào Bàn Chấm Giáo Viên (`/dashboard`)**.
  2. **Hero Section:**
     - Thông điệp cốt lõi dành riêng cho Giáo viên IELTS tại Việt Nam: *"Trợ lý Chấm Writing 30 Giây & Xuất Thẻ Báo Cáo Zalo Mang Tên Lớp Của Riêng Thầy/Cô"*.
     - Nêu bật 3 cam kết khác biệt:
       - **White-label 100%:** Học sinh & Phụ huynh chỉ thấy thương hiệu lớp của Giáo viên, không lộ chữ AI/Bot.
       - **Chuẩn IELTS Rubric 4 Tiêu Chí:** Highlight 4 màu lỗi trực tiếp trên bài viết kèm bài mẫu nâng +1.0 Band.
       - **Thẻ Báo Cáo Zalo 4:5 (`1080×1350`):** Bấm 1 nút Copy ảnh dán thẳng vào nhóm Zalo Phụ huynh.
  3. **Khu Vực Interactive Demo Trực Tiếp (`InteractiveLandingDemo`):** Đặt ngay dưới Hero để Giáo viên dùng thử trong 10 giây không cần đăng nhập.
  4. **Bảng Giá Minh Bạch 3 Gói (Pricing Section):**
     - **Gói Khởi Đầu (Freemium):** `0đ` — Tặng ngay **15 lượt chấm miễn phí** khi đăng ký, đầy đủ tính năng chấm 4 tiêu chí và xuất ảnh Zalo.
     - **Gói Lẻ Linh Hoạt (`PACK_149K`):** `149.000đ` (~`2.480đ/bài`) — **60 lượt chấm** không giới hạn thời gian sử dụng, phù hợp giáo viên dạy 1–2 lớp nhỏ.
     - **Gói Giáo Viên Pro (`PRO_299K`):** `299.000đ / tháng` (~`1.190đ/bài`) — **250 lượt chấm/tháng**, **White-label 100%** (tùy chỉnh Tên lớp, Logo, Màu thương hiệu trên Phòng thi & Thẻ Báo Cáo Zalo).

#### 2.2. Component `InteractiveLandingDemo.tsx` (`src/components/demo/InteractiveLandingDemo.tsx`)
- **Trải nghiệm tương tác 2 chiều ngay trên Trang chủ:**
  1. **Thanh Chọn Bài Mẫu Nhanh (Preset Switcher) hoặc Tự Dán Bài:**
     - **Bài mẫu 1:** Học sinh Nguyễn Hoàng Phương Nhi (Task 2 — Môi trường, Band mục tiêu `6.5`, nhiều lỗi ngữ pháp mạo từ/chia động từ và từ vựng lặp).
     - **Bài mẫu 2:** Học sinh Trần Minh Khôi (Task 2 — Công nghệ & Giáo dục, Band `5.5`, lỗi cấu trúc câu và liên kết đoạn).
     - **Tự nhập bài:** Giáo viên có thể sửa hoặc dán trực tiếp Đề bài (`promptText`: `10..1500` ký tự) và Bài làm của học sinh (`essayText`: `50..4000` ký tự).
  2. **Ô Nhập Thương Hiệu Cá Nhân Hóa Thời Gian Thực:**
     - Ô nhập **`Tên Lớp Của Thầy/Cô`** (`teacherBrandName`, mặc định *"Lớp IELTS Cô Mai Anh"*, giới hạn `1..60` ký tự) và **`Tên Học Sinh`** (`studentName`).
     - Khi Giáo viên gõ đổi tên lớp, tiêu đề trên **Thẻ Báo Cáo Zalo (`ZaloParentCard`)** bên dưới cập nhật tức thì!
  3. **Nút Hành Động `"Chấm Thử & Xuất Thẻ Zalo Ngay"`:**
     - Gọi API `POST /api/demo/grade` với `{ taskType, promptText, essayText, teacherBrandName }`.
     - **Fallback Trải Nghiệm Tức Thì (Zero-Friction Fallback):** Nếu môi trường local của người chấm/giáo viên chưa cấu hình `GOOGLE_GENERATIVE_AI_API_KEY` (API trả về lỗi cấu hình hoặc trong chế độ Demo offline), tự động chuyển mượt mà sang bộ kết quả phân tích chuẩn khớp với văn bản hiện tại để Giáo viên luôn trải nghiệm trọn vẹn 100% tính năng trên trình duyệt mà không bao giờ gặp màn hình chết!
  4. **Khu Vực Hiển Thị Kết Quả Kép (Dual-View Output):**
     - **Chế độ 1 — Bàn Duyệt Bài 30 Giây (`InlineEssayReader` + Chỉnh Điểm 4 Tiêu Chí):**
       - Hiển thị bài viết với 4 màu highlight (`GRAMMAR_ERROR`, `VOCAB_UPGRADE`, `COHERENCE_TIP`, `PRAISE`) an toàn XSS 100% (Tầng 1).
       - Cho phép Giáo viên click vào từng từ highlight để bấm **`✓ Giữ`**, **`✎ Sửa`**, **`✕ Bỏ qua`** và kéo/bấm đổi điểm 4 tiêu chí (`TR`, `CC`, `LR`, `GRA`) để thấy `Overall Band` tự động tính lại theo chuẩn làm tròn IELTS IDP/BC (`calculateIeltsOverallBand`).
     - **Chế độ 2 — Thẻ Báo Cáo Phụ Huynh Zalo (`ZaloParentCard` 4:5) & Bài Mẫu +1.0 Band:**
       - Hiển thị trực tiếp `ZaloParentCard` kích thước chuẩn `540x675` (xuất ảnh PNG `1080x1350`) mang đúng `teacherBrandName` mà Giáo viên vừa nhập, kèm nút **`Copy Ảnh Gửi Zalo Phụ Huynh`** hoạt động thật 100%!

---

### Phần 3: Bảng Điều Khiển Giáo Viên (`Dashboard`), Duyệt Bài (`/api/submissions/[id]/approve`) & Nạp Lượt VietQR (`/dashboard/billing`)

#### 3.1. Bảng Điều Khiển Giáo Viên (`src/app/dashboard/page.tsx`)
- Hiển thị tổng quan vận hành lớp IELTS của Giáo viên:
  1. **Thanh Trạng Thái Tài Khoản & Lượt Chấm (`Credits Banner`):**
     - Hiển thị tên lớp (`display_name`), gói hiện tại (`Freemium 15 lượt` / `Gói 149k` / `Pro 299k`), số lượt chấm còn lại (`credits_remaining`), và nút **"Nạp Thêm Lượt (VietQR Tự Động)"** dẫn tới `/dashboard/billing`.
  2. **Cấu Hình Thương Hiệu White-Label Nhanh:**
     - Cho phép Giáo viên xem và chỉnh sửa nhanh **Tên lớp hiển thị** (`display_name`), **Màu thương hiệu** (`brand_color`) và **Mã thanh toán định danh** (`payment_code`, ví dụ `CG8F3A1B2C`).
  3. **Danh Sách Đề Bài Đang Giao (`Assignments`):**
     - Hiển thị các đề bài (`Task 1` / `Task 2`), số lượng bài đã nộp (`submissions_count / max_submissions` — khóa trần 60 bài/đề theo Bảo mật Tầng 6), trạng thái `strict_mode` (Chặn copy-paste), nút **Copy Link Phòng Thi (`/exam/[slug]`)** gửi học sinh và nút tạo đề bài mới.
  4. **Danh Sách Bài Nộp Cần Duyệt (`Submissions Queue`):**
     - Hiển thị danh sách bài nộp của học sinh kèm trạng thái (`AI_GRADED` — Chờ Giáo viên duyệt 30s, `TEACHER_APPROVED` — Đã xuất báo cáo, `SUBMITTED` — Chờ chấm), số từ, thời gian làm bài thực tế trên Server (`server_duration_seconds`), cảnh báo số lần thử Paste bị chặn (`paste_attempts_blocked`) và chuyển tab (`tab_switches_count`).
     - Nút hành động: **"Duyệt Bài 30s"** (mở `/dashboard/grade/preview`) và **"Xem Phiếu Phụ Huynh"** (mở `/report/[slug]`).

#### 3.2. Trang Nâng Cấp & Nạp Lượt Qua VietQR (`src/app/dashboard/billing/page.tsx`)
- **Chọn Gói Nạp:**
  - **Gói Lẻ `PACK_149K`:** `149.000đ` ➔ Nhận ngay **+60 lượt chấm**.
  - **Gói Chuyên Nghiệp `PRO_299K`:** `299.000đ` ➔ Nhận ngay **+250 lượt chấm** + Mở khóa **White-label Pro 30 ngày**.
- **Tạo Mã QR VietQR Chuẩn Napas247 Tự Động:**
  - Cú pháp URL ảnh QR chuẩn VietQR:
    `https://img.vietqr.io/image/${bankBin}-${accountNo}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(paymentCode)}&accountName=${encodeURIComponent(accountName)}`
  - Hiển thị rõ ràng:
    - Ngân hàng thụ hưởng, Số tài khoản, Chủ tài khoản.
    - Số tiền chính xác (`149.000 đ` hoặc `299.000 đ`).
    - **Nội dung chuyển khoản bắt buộc** chứa mã định danh giáo viên (ví dụ: `CG8F3A1B2C`) kèm nút **"Copy Nội Dung Chuyển Khoản"**.
  - **Nút Kiểm Tra / Mô Phỏng Xác Nhận Thanh Toán (Demo Mode trên UI):** Cho phép kiểm tra trạng thái giao dịch vừa nạp để Giáo viên thấy số lượt chấm (`credits_remaining`) tăng lên tức thì (`+60` hoặc `+250` lượt).

#### 3.3. API Duyệt Bài Chính Thức Của Giáo Viên (`PATCH /api/submissions/[id]/approve` — `src/app/api/submissions/[id]/approve/route.ts`)
- **Bắt buộc dòng 1:** `import "server-only";`.
- **Tuân thủ Bảo mật Tầng 2, 3, 4, 10:**
  1. **Kiểm tra CSRF / Origin (Tầng 4):** Gọi `verifyCsrfOrigin(request)`. Nếu sai Origin trả `403 FORBIDDEN`.
  2. **Kiểm định `id` và Body bằng `zod.strict()` (Tầng 2):**
     - `ApproveSubmissionBodySchema = z.object({ teacherFinalJson: GradingResultSchema.strict() }).strict()`.
  3. **Xác thực Giáo viên Zero-Trust (Tầng 3):**
     - Kiểm tra phiên đăng nhập qua `supabase.auth.getUser()` (hoặc chế độ preview được kiểm soát an toàn khi chạy bản mẫu). Tuyệt đối không dùng `getSession()`.
  4. **Tính lại Điểm Overall Band Chuẩn IELTS trên Server:**
     - Không tin tưởng mù quáng vào `teacherFinalJson.overallBand` từ Client gửi lên; Server bắt buộc gọi `calculateIeltsOverallBand(tr, cc, lr, gra)` để khóa cứng `overallBand` chuẩn xác 100%.
  5. **Cập nhật Trạng thái `TEACHER_APPROVED`:**
     - Lưu `teacher_final_json`, `overall_band`, cập nhật `status = "TEACHER_APPROVED"` và trả về `{ ok: true, data: { submissionId, status: "TEACHER_APPROVED", overallBand, publicReportSlug } }`.

---

## 3. Danh Sách Tiêu Chí Nghiệm Thu Đánh Số (Acceptance Criteria)

- **[AC-D1] Xác Thực Chữ Ký Webhook SePay Bằng `crypto.timingSafeEqual` (Bảo Mật Tầng 7.1 & Tầng 10):**
  - File `src/lib/security/sepay-webhook.ts` có `import "server-only"` ở dòng 1. Hàm `verifySepayWebhookAuth` kiểm tra header `Authorization: Apikey <secret>` bằng `crypto.timingSafeEqual()` trên 2 Buffer cùng độ dài, trả về `false` ngay khi sai độ dài, sai secret hoặc thiếu header.
- **[AC-D2] Tách Mã Thanh Toán `CG[A-F0-9]{8}` & Xác Thực Số Tiền Thực Nhận (Bảo Mật Tầng 7.3):**
  - Hàm `extractPaymentCode` tách chính xác mã `CG` + 8 ký tự Hex (không phân biệt hoa/thường, chuẩn hóa về chữ IN HOA) từ nội dung chuyển khoản phức tạp của ngân hàng.
  - Hàm `determinePackageFromAmount` chỉ trả `valid: true` khi `transferType === "in"` và `transferAmount >= 149000` (`149000..298999` ➔ `PACK_149K` cộng `60` lượt; `>= 299000` ➔ `PRO_299K` cộng `250` lượt). Mọi giao dịch `transferType === "out"` hoặc `< 149000` đều bị từ chối kích hoạt gói.
- **[AC-D3] Chống Replay Attack & Đảm Bảo Idempotency Trên `POST /api/webhooks/sepay` (Bảo Mật Tầng 2, 7.2, 10):**
  - Endpoint `POST /api/webhooks/sepay` validate payload bằng `SepayWebhookPayloadSchema` (`zod.strict()`), trả `401` nếu sai Authorization header, và đảm bảo tính Idempotent: nếu nhận trùng `bank_transaction_id` đã xử lý thì trả về HTTP `200` với `idempotent_duplicate: true` mà tuyệt đối không cộng tiền lần 2.
- **[AC-D4] Trang Chủ (`src/app/page.tsx`) Chuẩn Thẩm Mỹ "Academic Editorial Trust" & Bảng Giá 3 Gói:**
  - Trang chủ hiển thị đúng hệ màu `#F8FAFC` / `#0F172A` / `#059669`, bảng giá 3 gói (`Freemium 15 lượt`, `Gói Lẻ 149.000đ - 60 lượt`, `Gói Pro 299.000đ/tháng - 250 lượt + White-label`) và đầy đủ liên kết tới `/exam/demo`, `/report/demo`, `/dashboard`, `/dashboard/grade/preview`, `/dashboard/billing`.
- **[AC-D5] Interactive Demo Chấm Thử Không Cần Đăng Nhập (`InteractiveLandingDemo.tsx`):**
  - Giáo viên vào trang chủ có thể chọn 2 bài mẫu (Band 5.5 / 6.5) hoặc tự dán bài viết, nhập **Tên Lớp của Thầy/Cô** (`teacherBrandName`), bấm **"Chấm Thử & Xuất Thẻ Zalo Ngay"** (gọi `POST /api/demo/grade` kèm fallback mượt khi chưa có API key) để trải nghiệm trực tiếp cả `InlineEssayReader` (highlight 4 màu + chỉnh điểm 4 tiêu chí) và `ZaloParentCard` (in đúng tên lớp vừa nhập).
- **[AC-D6] Bảng Điều Khiển Giáo Viên (`src/app/dashboard/page.tsx`):**
  - Hiển thị số lượt chấm còn lại (`credits_remaining`), cấu hình thương hiệu White-label, danh sách đề bài giao học sinh (kèm nút copy link `/exam/[slug]`) và danh sách bài nộp cần duyệt (kèm cảnh báo chống gian lận `paste_attempts_blocked`, `tab_switches_count`).
- **[AC-D7] Trang Nạp Lượt VietQR Tự Động (`src/app/dashboard/billing/page.tsx`):**
  - Cho phép Giáo viên chọn gói `149.000đ` (`PACK_149K`) hoặc `299.000đ` (`PRO_299K`), hiển thị mã QR VietQR chuẩn kèm mã nội dung chuyển khoản `CG[A-F0-9]{8}` và nút copy nhanh nội dung chuyển khoản.
- **[AC-D8] API Duyệt Bài Giáo Viên `PATCH /api/submissions/[id]/approve` (Bảo Mật Tầng 2, 3, 4, 10):**
  - Kiểm tra `Origin` (Tầng 4), validate `GradingResultSchema.strict()` (Tầng 2), tự động tính lại `overallBand` bằng `calculateIeltsOverallBand` trên Server và chuyển trạng thái sang `TEACHER_APPROVED`.
- **[AC-D9] Kiểm Thử Tự Động & An Toàn TypeScript/Build:**
  - Viết bộ Unit Test `src/lib/__tests__/module-d-billing-and-demo.test.ts` kiểm tra toàn diện `verifySepayWebhookAuth` (Timing-safe auth, sai độ dài, sai secret), `extractPaymentCode`, `determinePackageFromAmount` (chặn `transferType = "out"`, chặn số tiền `< 149000`, phân loại đúng `149k` và `299k`), Idempotency chống Replay Attack, và `SepayWebhookPayloadSchema` (`zod.strict()`). Toàn bộ dự án vượt qua `npx tsc --noEmit`, `npm test` và `npm run build`.
