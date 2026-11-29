# 🔌 Hợp Đồng API Routes, Rate Limits & Biến Môi Trường — CoGrade.vn

Tài liệu này định nghĩa thống nhất toàn bộ giao tiếp giữa Frontend và Backend cho `coder-agent`, `tester-agent` và `security-agent`.

---

## 1. Quy Chuẩn Phản Hồi API & Error Masking (Bảo mật Tầng 10)

Mọi API Route trong `src/app/api/**` trả về JSON theo cấu trúc đồng nhất sau (không bao giờ trả `error.stack` hay thông báo lỗi SQL thô):

```typescript
// Khi thành công (HTTP 200 / 201)
type ApiSuccess<T> = {
  ok: true;
  data: T;
};

// Khi thất bại (HTTP 400 / 401 / 403 / 404 / 429 / 500)
type ApiError = {
  ok: false;
  error: {
    code:
      | "VALIDATION_ERROR"
      | "UNAUTHORIZED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "RATE_LIMITED"
      | "OUT_OF_CREDITS"
      | "SUBMISSION_LIMIT_REACHED"
      | "UNREADABLE_IMAGE"
      | "INTERNAL_ERROR";
    messageVi: string; // Thông báo tiếng Việt lịch sự hiển thị cho người dùng
  };
};
```

---

## 2. Danh Sách Các API Endpoints Cốt Lõi (MVP)

### A. Trang Chủ — Interactive Demo Không Cần Đăng Nhập
* **`POST /api/demo/grade`**
  * **Mục đích:** Cho Giáo viên vào trang chủ dán thử 1 bài IELTS của học sinh họ để trải nghiệm sức mạnh chấm Inline + xem trước Thẻ Báo Cáo Zalo trong 10 giây.
  * **Bảo mật & Rate Limit:**
    * Giới hạn cứng: **2 requests / IP / 24 giờ** + kiểm tra `Origin` header.
    * Không nhận upload ảnh ở chế độ Demo (chỉ nhận văn bản để tránh tốn phí Vision API).
  * **Body (`zod.strict()`):**
    * `taskType`: `"TASK_1" | "TASK_2"`
    * `promptText`: `string` (`10..1500` ký tự)
    * `essayText`: `string` (`50..4000` ký tự)
    * `teacherBrandName`: `string` (`1..60` ký tự — để điền thử lên Thẻ Báo Cáo Zalo)
  * **Response:** `ApiSuccess<GradingResult>`

### B. Luồng Học Sinh Làm Bài & Nộp Bài (Không Cần Tài Khoản)
1. **`POST /api/exam/[slug]/start`**
   * **Mục đích:** Khi học sinh nhập tên và bấm "Bắt đầu làm bài", Server kiểm tra đề còn mở không (`is_active = true` và `submissions_count < max_submissions`), tạo bản ghi `submissions` ở trạng thái `STARTED` với `started_at = now()` trên Server (Tầng 11) và trả về `submissionId` + `submissionToken` (HMAC ký theo `submissionId`).
   * **Rate Limit:** 10 requests / IP / giờ.
2. **`POST /api/exam/[slug]/ocr`**
   * **Mục đích:** Nếu học sinh nộp ảnh chụp bài viết tay, tải file `FormData` lên Server -> Kiểm tra **Magic Bytes** (PNG/JPEG/WebP <= 5MB, Tầng 8) -> Lưu vào bucket riêng tư của Supabase Storage -> Gọi `ocrAgent` trích xuất văn bản cho học sinh kiểm tra xác nhận trước khi nộp.
   * **Rate Limit:** 5 requests / IP / giờ.
3. **`POST /api/exam/[slug]/submit`**
   * **Mục đích:** Học sinh nộp bài chính thức (kèm `submissionId` và `submissionToken`). Server tính `server_duration_seconds = EXTRACT(EPOCH FROM (now() - started_at))`, tăng `submissions_count` của đề bài.
   * **Cơ chế trừ Credit thông minh:**
     * Lưu bài nộp ở trạng thái `SUBMITTED` trước (để không bao giờ mất bài của học sinh kể cả khi giáo viên vừa hết lượt chấm!).
     * Nếu giáo viên còn lượt chấm (`deduct_teacher_credit_atomic > -1`), tự động kích hoạt Pipeline AI chấm nháp và chuyển sang `AI_GRADED`. Nếu giáo viên hết lượt, giữ ở `SUBMITTED` chờ giáo viên nạp thêm lượt rồi bấm "Chấm AI".

### C. Luồng Bàn Chấm Bài Của Giáo Viên (Yêu Cầu Đăng Nhập Google — `supabase.auth.getUser()`)
1. **`POST /api/submissions/[id]/grade`**
   * **Mục đích:** Giáo viên chủ động bấm chấm AI (cho bài đang ở trạng thái `SUBMITTED` hoặc giáo viên tự paste bài trực tiếp vào Dashboard).
   * **Bảo mật:** Xác thực `auth.uid()`, kiểm tra quyền sở hữu `teacher_id === user.id`, gọi `deduct_teacher_credit_atomic(user.id)` trước khi gọi AI.
2. **`PATCH /api/submissions/[id]/approve`**
   * **Mục đích:** Giáo viên sau 30 giây duyệt/sửa lỗi Inline, chỉnh điểm 4 tiêu chí hoặc sửa lời phê Phụ huynh bấm **"Hoàn tất & Xuất Báo Cáo"**.
   * **Body (`zod.strict()`):** `teacherFinalJson` (theo đúng `GradingResultSchema`). Server tự động tính lại `overallBand` chuẩn và chuyển `status = 'TEACHER_APPROVED'`, trả về `public_report_slug`.

### D. Luồng Xem Báo Cáo Công Khai Cho Học Sinh (`/report/[reportSlug]`)
* **Server Component / `GET /api/reports/[reportSlug]`**
  * **Bảo mật PII (Tầng 9):** Chỉ truy vấn duy nhất bài nộp khớp `public_report_slug` và `status = 'TEACHER_APPROVED'`. Chỉ trả về: Tên học sinh, Đề bài, Bài viết + Chú thích đã được giáo viên duyệt (`acceptedByTeacher === true`), Điểm số, Bài mẫu nâng band, và Thương hiệu của Giáo viên (`display_name`, `brand_logo_url`, `brand_color`). **Tuyệt đối không trả về `parent_phone`, `email` giáo viên, hay `ai_draft_json` chưa duyệt.**

### E. Webhook Thanh Toán VietQR Tự Động (SePay / Casso)
* **`POST /api/webhooks/sepay`**
  * **Bảo mật (Tầng 7):**
    1. Đọc header `Authorization: Apikey <SEPAY_WEBHOOK_SECRET>` và so sánh hằng thời gian bằng `crypto.timingSafeEqual`.
    2. Parse body qua schema chặt chẽ, kiểm tra `transferType === "in"`.
    3. Dùng Regex tách mã thanh toán `CG[A-F0-9]{8}` từ nội dung chuyển khoản (`content`).
    4. Gọi hàm RPC nguyên tử `process_sepay_webhook_atomic(id, paymentCode, transferAmount, rawPayload)`.
    5. Luôn trả HTTP `200 { "ok": true }` khi xử lý xong hoặc trùng giao dịch (Idempotent) để SePay không retry vô tận.

---

## 3. Quy Tắc Biến Môi Trường (`.env.local`)
* Chỉ có **2 biến duy nhất** được phép mang tiền tố `NEXT_PUBLIC_`:
  1. `NEXT_PUBLIC_SUPABASE_URL`
  2. `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  *(Và tùy chọn `NEXT_PUBLIC_APP_URL` cho domain web).*
* Tất cả các khóa còn lại **TUYỆT ĐỐI KHÔNG** có `NEXT_PUBLIC_` và chỉ được đọc trong các file có `import "server-only"`.
