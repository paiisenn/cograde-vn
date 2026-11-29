# 18. Nâng Cấp Đăng Ký Auth, Header Phân Quyền Thông Minh & Truy Vấn Đề Thi Thực Tế (2026-10-28)

Tài liệu này ghi nhận các cải tiến UX, bảo mật và sửa lỗi quan trọng giúp sản phẩm CoGrade.vn vận hành trơn tru trên CSDL thật Supabase PostgreSQL.

---

## 1. Tự Động Chuẩn Hóa URL Supabase & Khả Năng Chịu Lỗi Zero-Crash
- **Hàm `getSanitizedSupabaseUrl()` (`src/lib/supabase/config-check.ts`):** Tự động loại bỏ đuôi `/rest/v1/` và dấu `/` thừa nếu người dùng copy nhầm đường dẫn REST API từ Supabase Dashboard, ngăn chặn triệt để lỗi 404 tại endpoint Auth.
- **Zero-Crash Fallback (`src/lib/supabase/db-repository.ts`):** Thay thế `throw new Error("CANNOT_INIT_DB_TEACHER")` bằng cơ chế fallback an toàn kèm log cảnh báo để không bao giờ gây crash Server Component.

## 2. Đăng Ký Tài Khoản Không Bị Chặn Rate Limit & Real-time Inline Validation
- **API `POST /api/auth/register`:** Sử dụng `adminClient.auth.admin.createUser({ email_confirm: true })` giúp kích hoạt ngay tài khoản giáo viên (tặng sẵn 15 lượt chấm trên bảng `public.teachers`) mà **không vướng lỗi `429: email rate limit exceeded`** từ dịch vụ SMTP miễn phí của Supabase, sau đó tự động đăng nhập vào `/dashboard`.
- **Real-time Inline Validation (`/login`):**
  - Bắt lỗi trực tiếp ngay khi gõ dưới trường Email (bao gồm lỗi tên miền thiếu như `test1@g.com`, sai cú pháp email, hoặc email đã tồn tại), hiển thị thông báo màu đỏ và viền đỏ trực quan.
  - Bổ sung trường **Nhập lại mật khẩu (Confirm Password)** đối chiếu thời gian thực (báo đỏ khi lệch, báo xanh khi khớp).
  - Bổ sung nút **Ẩn / Xem mật khẩu** (`Eye` / `EyeOff`) cho cả hai trường mật khẩu.

## 3. Khắc Phục Pop-up Che Header & Header Phân Quyền Theo Vai Trò (`SiteHeader.tsx`)
- **Chống Pop-up che Header:** Nâng `SiteHeader` lên `sticky top-0 z-50`; chuẩn hóa neo Pop-up trong `InlineEssayReader.tsx` (`relative inline-block align-baseline`) và gỡ lớp `absolute z-30` lồng thừa trong `AnnotationPopover.tsx`.
- **Role-Aware Header:**
  - **Trang chủ (`/`):** Menu giới thiệu (`Trang chủ`, `Tính năng`, `Chấm thử 30s`, `Bảng giá`) + nút `Đăng nhập` và `Dành cho Giáo viên ➔`.
  - **Phòng thi Học sinh (`/exam/[slug]`):** Ẩn 100% menu giáo viên, chỉ hiện huy hiệu *"Phòng Thi IELTS Writing Trực Tuyến"* & *"Giám sát chống gian lận"*.
  - **Báo cáo Phụ huynh (`/report/[slug]`):** Ẩn 100% menu giáo viên, chỉ hiện huy hiệu *"Phiếu Báo Cáo Kết Quả Bài Viết"*.
  - **Dashboard Giáo viên (`/dashboard/**`):** Hiển thị đầy đủ thanh điều hướng công việc (`Tổng quan`, `Bàn duyệt bài 30s`, `Nạp lượt chấm`).

## 4. Truy Vấn Chính Xác Đề Thi Mới Tạo Trên Supabase (`/exam/[slug]`)
- Cập nhật `GET /api/exam/[slug]/start` ưu tiên truy vấn bảng `assignments` trên Supabase PostgreSQL thật theo `share_slug`, đảm bảo khi giáo viên tạo đề mới (VD: `test 1`, `homework 1`) thì link phòng thi hiển thị đúng 100% tiêu đề, đề bài và tên lớp.
- Đồng bộ song song `createLocalAssignment` trong `POST /api/dashboard` và thêm trạng thái tải đề (`isLoadingAssignment`) trong `StudentExamRoomPage` để không còn hiện nháy tên đề mẫu.
- Kiểm thử tự động: `tests/unit/auth-register-and-validation.test.ts` (**5/5 PASS**) & `tests/unit/exam-slug-resolution.test.ts` (**4/4 PASS**).
