# 02. Chi Tiết Các Chức Năng & Tính Năng — CoGrade.vn

Tài liệu này mô tả đầy đủ các chức năng và tính năng đã được thiết kế, đặc tả nghiệm thu (Acceptance Criteria) và triển khai trên 4 phân hệ (Modules) cùng các lớp bảo mật, hiệu năng và kinh doanh của **CoGrade.vn**.

---

## 1. Module A — Core AI Engine (Chấm IELTS Writing Multi-Agent)

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Pipeline 4 AI Agents chuyên biệt** | `Agent 1 (ocrAgent)` ➔ Chạy song song `Promise.all([Agent 2 (examinerAgent), Agent 3 (linguistAgent)])` ➔ `Agent 4 (parentReportAgent)` |
| **OCR Vở Viết Tay Nguyên Văn** | Sử dụng `gemini-2.5-flash` đọc chữ viết tay tiếng Anh của học sinh VN theo chuẩn **Verbatim Transcription** (không tự sửa lỗi chính tả/ngữ pháp, giữ đúng chia đoạn). Trả `UNREADABLE_IMAGE` nếu ảnh quá mờ để không trừ oan lượt chấm. |
| **Chấm 4 Tiêu Chí Chuẩn IDP/BC** | Phân nhánh chặt chẽ **Task 1** (Task Achievement — bắt lỗi thiếu Overview/đưa ý kiến cá nhân) vs **Task 2** (Task Response — bắt lỗi thiếu vế đề bài, cảnh báo dưới 250 từ), chống chấm nương tay (*Anti-Inflation Rule*). |
| **Công thức Tính Overall Bằng Code** | Không để AI tự cộng điểm. Code TypeScript thực thi chuẩn quy tắc làm tròn `0.25 ➔ 0.5` và `0.75 ➔ 1.0` (`Math.round(((tr + cc + lr + gra) / 4) * 2) / 2`). |
| **Bắt Lỗi Inline Chính Xác Tuyệt Đối** | Sinh 8–18 chú thích (`GRAMMAR_ERROR`, `VOCAB_UPGRADE`, `COHERENCE_TIP`, `PRAISE`) với `exactQuote` dài 2–12 từ nguyên văn. Tầng hậu kiểm tự động loại bỏ các chú thích không khớp `essayText.includes(exactQuote)`. |
| **Bài Mẫu Nâng +1.0 Band & Top 5 Vocab** | Viết lại bài nâng khoảng +1.0 Band nhưng giữ nguyên 100% ý tưởng của học sinh, kèm tối đa 5 cụm từ/collocations học thuật có nghĩa tiếng Việt & ví dụ ngữ cảnh. |
| **Nhận Xét Phụ Huynh Tiếng Việt** | Tự động soạn 3 khối dễ hiểu cho cha mẹ VN: *Thái độ & Chuyên cần*, *Điểm sáng hôm nay*, *Mục tiêu tuần tới*. |
| **Chống Prompt Injection (Tầng 5)** | Bọc bài làm học sinh trong thẻ `<untrusted_student_essay>` sau khi khử thẻ đóng/mở giả mạo, khóa System Prompt bỏ qua mọi mệnh lệnh đổi điểm nằm trong bài viết. |

---

## 2. Module B — Teacher Co-Grader Studio (Bàn Duyệt Bài 30 Giây)

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Bố cục Split-Screen Desktop-First** | Cột trái 60% hiển thị đề bài thu gọn + bài viết (*Source Serif 4*, `17px`, `leading-[1.95]`); Cột phải 40% là bảng điều khiển 3 Tabs cuộn độc lập. |
| **Highlight 4 Màu An Toàn (Zero-XSS)** | Tách văn bản thành `TextSegment[]` (dùng `useMemo`) và render bằng JSX thuần (cấm tuyệt đối `dangerouslySetInnerHTML`): Đỏ (Ngữ pháp), Vàng (Từ vựng), Xanh dương (Mạch văn), Xanh lá (Khen ngợi). |
| **Pop-up Duyệt Lỗi 1 Chạm** | Bấm vào cụm từ highlight để mở `AnnotationPopover` (neo chính xác dưới từ bằng `inline-block align-baseline`, không che khuất `SiteHeader` `z-50`): thực hiện **✓ Giữ**, **✎ Sửa gợi ý/giải thích**, hoặc **✕ Bỏ qua**. |
| **Chỉnh Điểm 4 Tiêu Chí Thời Gian Thực** | Chọn nhanh Band điểm từng tiêu chí (`4.0`–`9.0`, bước `0.5`), tự động tính lại `Overall Band` ngay tức thì cả ở Client lẫn Server khi lưu. |
| **Xem & Sửa Trực Tiếp Thẻ Báo Cáo Zalo** | Chỉnh sửa 3 dòng nhận xét tiếng Việt gửi phụ huynh, xem thay đổi tức thì trên bản preview Thẻ `1080×1350px`. |
| **Lưu Bài Chấm & Mở Khóa Báo Cáo** | Nút **"Lưu bài chấm"** gọi `PATCH /api/submissions/[id]/approve`, lưu `teacherFinalJson` vào Supabase PostgreSQL, chuyển `status = 'TEACHER_APPROVED'`, đồng bộ cache và hiện thanh công cụ **Copy Link Gửi Phụ Huynh** + **Mở Xem Phiếu Báo Cáo**. |

---

## 3. Module C — Student Exam Room & Zalo Parent Card

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Phòng Thi 1 Chạm Không Cần Tài Khoản** | Mở link `/exam/[slug]`, tải chính xác đề bài từ Supabase theo `share_slug` (kèm màn hình chờ loading mượt mà), chỉ cần nhập họ tên để vào thi. |
| **Chống Gian Lận Client & Server** | Tắt kiểm tra chính tả (`spellCheck={false}`), tắt Grammarly (`data-gramm="false"`), chặn `onPaste` khi bật `strict_mode`, đếm số lần rời tab, đồng hồ đếm ngược tự nộp khi hết giờ, và **xác thực thời gian làm bài bằng HMAC-SHA256 trên Server**. |
| **Chuyển Đổi Gõ Máy / Chụp Ảnh OCR** | Hỗ trợ tải ảnh vở viết tay (kiểm tra Magic Bytes chỉ nhận PNG/JPEG/WebP ≤ 5MB, cấm `.svg`), trích xuất văn bản để học sinh kiểm tra lại trước khi bấm Nộp bài. |
| **Chống Mất Bài & Chống Đốt Credit** | Lưu bài ở trạng thái `SUBMITTED` trước khi trừ credit; khóa giới hạn số bài nộp mỗi đề (`max_submissions`) và giới hạn 5 lượt nộp/IP/giờ. |
| **Xuất Ảnh Thẻ Báo Cáo Zalo (`1080×1350px`)** | Component `ZaloParentCard` chuẩn tỷ lệ `4:5` (540×675px nhân `pixelRatio: 2`), lazy-load `html-to-image`, hỗ trợ **Copy Ảnh trực tiếp vào Clipboard** (dán thẳng vào Zalo PC/Web) và **Tải PNG**, xử lý tốt tên tiếng Việt dài không vỡ khung. |
| **Trang Báo Cáo Công Khai (`/report/[slug]`)** | Hiển thị bài chữa chi tiết đã duyệt, điểm số, bài mẫu nâng Band, Top 5 từ vựng và Thẻ Zalo; lọc sạch 100% PII (ẩn SĐT phụ huynh, email giáo viên, bản nháp chưa duyệt). |

---

## 4. Module D — Landing Demo, Teacher Dashboard, Auth & VietQR Billing

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Interactive Landing Demo (`/`)** | Giáo viên dán bài viết bất kỳ và trải nghiệm Bàn Duyệt Bài 30s + Thẻ Báo Cáo Zalo ngay tại trang chủ không cần đăng nhập (Rate limit 2 lần/IP/24h; phản hồi demo tức thì khi chưa cấu hình AI key). |
| **Đăng Ký / Đăng Nhập Giáo Viên (`/login`)** | Hỗ trợ Email + Mật khẩu và Google OAuth (`/auth/callback`). API riêng `POST /api/auth/register` kích hoạt ngay (`email_confirm: true`) loại bỏ lỗi `429: email rate limit exceeded`. Có **Real-time Inline Validation** màu đỏ ngay dưới ô Email (chặn tên miền thiếu như `test1@g.com`), ô **Nhập lại mật khẩu** so khớp trực tiếp và nút **Ẩn/Xem mật khẩu**. |
| **Teacher Dashboard (`/dashboard`)** | Hiển thị banner trạng thái kết nối DB Supabase trực quan; quản lý thương hiệu lớp White-label (Tên lớp, màu thương hiệu); tạo đề bài mới tự sinh `share_slug` + Copy link phòng thi; hàng đợi bài nộp sắp xếp mới nhất lên đầu kèm nút mở nhanh Bàn Duyệt Bài 30s & Phiếu Phụ Huynh. |
| **Thanh Toán VietQR Tự Động (`/dashboard/billing`)** | 3 gói minh bạch: **Freemium** (tặng sẵn 15 lượt), **Gói Lẻ 149.000đ** (60 lượt không hết hạn), **Gói Pro 299.000đ/tháng** (250 lượt + full White-label). Mã chuyển khoản định danh `CG[A-F0-9]{8}` kết nối Webhook SePay (`POST /api/webhooks/sepay`) xác thực `crypto.timingSafeEqual` và cộng lượt nguyên tử qua PostgreSQL RPC chống cộng tiền 2 lần. |
| **Header Phân Quyền Thông Minh (`SiteHeader.tsx`)** | Cố định `z-50`, tự động hiển thị đúng ngữ cảnh cho từng vai trò (Giáo viên / Học sinh / Phụ huynh / Khách vãng lai). |
