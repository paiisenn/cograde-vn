# 17. Đặc Tả Lưu Trữ 100% CSDL Thật Supabase PostgreSQL, Xác Thực Auth & Chế Độ Hybrid Test Nhanh

Tài liệu này đặc tả kiến trúc chuyển đổi toàn bộ hệ thống CoGrade.vn từ lưu trữ tạm thời sang **Cơ sở dữ liệu PostgreSQL thật trên Supabase Cloud**, tích hợp **Supabase Auth (Email + Google OAuth)** và hỗ trợ **Chế độ Hybrid (Tự động khởi tạo Giáo viên mặc định trên DB thật khi test nhanh)**.

---

## 1. Bối cảnh & Yêu cầu của Founder
- **Hệ quản trị CSDL:** Supabase Cloud (PostgreSQL) theo chuẩn hợp đồng dữ liệu bất biến tại `supabase/migrations/001_schema_rls_atomic.sql`.
- **Tài khoản Giáo viên:**
  1. Hỗ trợ trang **Đăng nhập / Đăng ký thật (`/login`)** bằng cả **Email + Mật khẩu** và **Google OAuth** (`/auth/callback`), kèm nút Đăng xuất an toàn.
  2. Hỗ trợ **Chế độ Hybrid Test Nhanh trên DB thật**: Khi Founder hoặc Giáo viên mở `/dashboard` hoặc học sinh nộp bài vào `/exam/demo` mà chưa đăng nhập phiên auth riêng, hệ thống tự động tìm hoặc khởi tạo tài khoản Giáo viên mặc định (`demo-teacher@cograde.vn`) trong `auth.users` và `public.teachers` trên Supabase PostgreSQL thật (kèm seed đề bài mẫu `demo`). Mọi thay đổi (sửa thương hiệu, nộp bài, chấm bài, lưu duyệt bài, xem báo cáo phụ huynh) đều **đọc và ghi trực tiếp 100% trên bảng PostgreSQL thật của Supabase Cloud**.
  3. **Khả năng chịu lỗi (Resilience & Zero-Crash Fallback):** Nếu người dùng chưa điền 3 biến khóa Supabase thật trong file `.env.local` (`isSupabaseAdminConfigured() === false`), hệ thống tự động fallback về `local-store.ts` để không bao giờ bị crash hay treo DNS, đồng thời hiển thị Badge/Banner trực quan trên Dashboard thông báo rõ trạng thái kết nối DB.

---

## 2. Luồng Nghiệp Vụ & Kiến Trúc Dữ Liệu

### 2.1. Luồng Xác thực Giáo viên (Supabase Auth)
1. **Đăng ký / Đăng nhập (`/login`):**
   - Form Đăng nhập & Đăng ký chuyển đổi mượt mà.
   - Đăng nhập/Đăng ký bằng Email & Mật khẩu qua `@supabase/ssr` (`supabase.auth.signInWithPassword` / `signUp`).
   - Đăng nhập bằng Google OAuth qua `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: .../auth/callback } })`.
2. **Kích hoạt tài khoản Giáo viên trên PostgreSQL:**
   - PostgreSQL Trigger `on_auth_user_created` (trong `001_schema_rls_atomic.sql`) tự động thêm một bản ghi vào bảng `public.teachers`, cấp sẵn **15 lượt chấm miễn phí**, mã chuyển khoản `CG...`, và tên hiển thị.
3. **Đăng xuất (`/api/auth/signout`):**
   - Xóa sạch cookies phiên đăng nhập và chuyển hướng về `/login` hoặc `/`.

### 2.2. Luồng Hybrid Test Nhanh Trên DB Thật (`getOrSeedDefaultDbTeacher`)
- Khi người dùng truy cập `/dashboard` hoặc học sinh vào `/exam/demo` mà chưa đăng nhập phiên `supabase.auth.getUser()`:
  - Nếu `isSupabaseAdminConfigured() === true`:
    1. Kiểm tra tài khoản `demo-teacher@cograde.vn` trong `auth.users` qua `adminSupabase.auth.admin.listUsers()`.
    2. Nếu chưa có, tạo user `demo-teacher@cograde.vn` qua `adminSupabase.auth.admin.createUser()` (Trigger SQL tự động tạo `public.teachers`).
    3. Đảm bảo đề bài mẫu `demo` tồn tại trong bảng `public.assignments` gắn với `teacher_id` của demo teacher.
    4. Trả về toàn bộ dữ liệu từ bảng `public.teachers`, `public.assignments`, `public.submissions` thật trên Supabase Cloud!

### 2.3. Luồng Học Sinh Nộp Bài Vào DB Thật (`/api/exam/[slug]/submit`)
1. Học sinh vào `/exam/[slug]`, nhập tên `abc` ➔ Server kiểm tra đề bài trong bảng `public.assignments`.
2. Tạo bản ghi trong `public.submissions` với `status = 'STARTED'` và trả `submissionToken` HMAC.
3. Học sinh bấm Nộp bài ➔ Server đối soát HMAC, cập nhật `public.submissions` với `status = 'SUBMITTED'` và nội dung bài viết.
4. Gọi RPC nguyên tử `deduct_teacher_credit_atomic(teacher_id)` trừ 1 credit trên DB thật.
5. Tạo bản chấm nháp và cập nhật `public.submissions` thành `status = 'AI_GRADED'`.

### 2.4. Luồng Giáo Viên Duyệt & Lưu Bài Chấm Trên DB Thật (`PATCH /api/submissions/[id]/approve`)
1. Giáo viên chỉnh sửa lỗi và điểm 4 tiêu chí trên Bàn Duyệt Bài 30s.
2. Bấm nút **"Lưu bài chấm"** ➔ Gửi `PATCH /api/submissions/${submissionId}/approve`.
3. Server tính lại `overallBand` chuẩn IDP/BC, cập nhật bản ghi `public.submissions` trên Supabase:
   - `teacher_final_json = verifiedFinalJson`
   - `overall_band = verifiedOverallBand`
   - `status = 'TEACHER_APPROVED'`
   - `updated_at = now()`
4. Xóa Client Router Cache và trả về `publicReportSlug` để mở khóa xem phiếu báo cáo phụ huynh tại `/report/[slug]`.

### 2.5. Luồng Xem Báo Cáo Phụ Huynh Trên DB Thật (`/report/[slug]`)
1. Server Component truy vấn bài nộp từ bảng `public.submissions` có `public_report_slug = slug` và `status = 'TEACHER_APPROVED'`.
2. Đưa qua bộ lọc Bảo mật Tầng 9 (`sanitizePublicReportData`): chỉ trả về điểm số, nhận xét đã duyệt, thương hiệu giáo viên; loại bỏ triệt để PII (SĐT, Email).

---

## 3. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- **`[AC-DB1]` Cấu hình `.env.local` & Nhận diện Trạng thái DB:**
  - Dự án có sẵn file `.env.local` mẫu chuẩn với các biến `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
  - Hàm `isSupabaseAdminConfigured()` nhận diện chính xác khi người dùng điền URL và Service Key thật (`true`) vs khi còn để giá trị mẫu/trống (`false`).
  - Dashboard hiển thị Badge trạng thái: `🟢 Supabase DB (Live)` hoặc `🟡 Local Fallback`.

- **`[AC-DB2]` Tự Động Khởi Tạo Demo Teacher Trên DB Thật (Idempotent):**
  - Khi cấu hình Supabase hợp lệ, hàm `getOrSeedDefaultDbTeacher(adminSupabase)` tự động tạo hoặc lấy tài khoản `demo-teacher@cograde.vn` và đề bài `demo` trên PostgreSQL thật mà không bao giờ bị lỗi duplicate key.

- **`[AC-DB3]` Trang Đăng Nhập / Đăng Ký `/login` & Callback:**
  - Giao diện `/login` hỗ trợ chuyển đổi Đăng nhập / Đăng ký bằng Email + Mật khẩu và nút Đăng nhập bằng Google.
  - Route `/auth/callback` xử lý trao đổi code lấy session thành công và điều hướng về `/dashboard`.
  - Route `/api/auth/signout` xóa session cookie và chuyển hướng an toàn.

- **`[AC-DB4]` API Dashboard (`GET`, `POST`, `PATCH /api/dashboard`) Lưu DB Thật:**
  - `GET /api/dashboard`: Đọc danh sách đề bài và bài nộp trực tiếp từ `public.assignments` và `public.submissions` của giáo viên đang đăng nhập (hoặc demo teacher nếu chưa đăng nhập).
  - `POST /api/dashboard`: Tạo đề bài mới chèn thẳng vào bảng `public.assignments` trên Supabase.
  - `PATCH /api/dashboard`: Cập nhật `display_name`, `brand_color` vào bảng `public.teachers`, hoặc gọi RPC `process_sepay_webhook_atomic` / cập nhật credits trực tiếp trên DB thật.

- **`[AC-DB5]` Phòng Thi Học Sinh Đọc & Ghi Vào DB Thật:**
  - `POST /api/exam/[slug]/start` và `POST /api/exam/[slug]/submit` ghi trực tiếp bản ghi vào bảng `public.submissions` trên Supabase PostgreSQL khi cấu hình DB hợp lệ.
  - Bài nộp xuất hiện tức thì trong hàng đợi duyệt bài của giáo viên trên Supabase.

- **`[AC-DB6]` Bàn Duyệt Bài 30s & API Phê Duyệt (`PATCH /api/submissions/[id]/approve`):**
  - Mở đúng bài nộp từ bảng `public.submissions` trên Supabase (xử lý an toàn UUID, không gây lỗi cú pháp nếu truyền `preview`).
  - Nút **"Lưu bài chấm"** cập nhật `status = 'TEACHER_APPROVED'` và `teacher_final_json` vào PostgreSQL thật.

- **`[AC-DB7]` Trang Báo Cáo Phụ Huynh `/report/[slug]`:**
  - Hiển thị bài nộp đã duyệt từ Supabase DB thật, áp dụng bộ lọc PII Tầng 9.
  - Nếu bài chưa duyệt, hiển thị thông báo chờ giáo viên duyệt.

- **`[AC-DB8]` Kiểm Thử Tự Động & Typecheck:**
  - `npx tsc --noEmit` đạt 0 lỗi.
  - Viết bộ test `tests/unit/supabase-db-repository.test.ts` kiểm thử toàn bộ các hàm repository, fallback và logic an toàn UUID.

---

## 5. Xử Lý Trường Hợp Biên (Edge Cases) & Tự Động Chuẩn Hóa URL
1. **Tự động chuẩn hóa Supabase Project URL (`getSanitizedSupabaseUrl`):**
   - Khi copy từ Supabase Dashboard, người dùng thường copy nhầm đường dẫn REST API (có đuôi `/rest/v1/`).
   - Hàm `getSanitizedSupabaseUrl()` tự động cắt bỏ `/rest/v1/` và dấu `/` ở cuối trước khi khởi tạo client (`client.ts`, `server.ts`, `admin.ts`), ngăn chặn lỗi 404 khi gọi Supabase Auth API.
2. **Khả năng chịu lỗi Zero-Crash:**
   - Trong `getOrSeedDefaultDbTeacher`, nếu chưa khởi tạo giáo viên hoặc có lỗi bất ngờ, hệ thống trả về fallback demo profile kèm log cảnh báo thân thiện, tuyệt đối không quăng `throw new Error("CANNOT_INIT_DB_TEACHER")` gây crash Server Component.


