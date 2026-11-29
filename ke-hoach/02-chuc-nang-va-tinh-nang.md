# 02. Chi Tiết Các Chức Năng & Tính Năng — CoGrade.vn (V2)

Tài liệu này mô tả đầy đủ các chức năng và tính năng của **CoGrade.vn** bao gồm phân hệ mới **Quản lý Lớp học & Tài khoản Học sinh (V2)**, 4 Module lõi (A, B, C, D) và **Cấu trúc 3 Gói Cước linh hoạt**.

---

## 1. Quản Lý Lớp Học, Tài Khoản Học Sinh & Thống Kê Tiến Bộ (Trọng tâm V2)

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Quản lý Lớp học (`classes`)** | Giáo viên tạo/chỉnh sửa/lưu trữ lớp học (Tên lớp, mục tiêu Band, mô tả). Mỗi đề bài IELTS có thể giao thẳng cho 1 hoặc nhiều lớp. |
| **Cơ chế Hạn mức 10 Lớp (Quota Guard)** | Tài khoản **Free** tạo miễn phí tối đa **10 lớp học** đang hoạt động. Từ **lớp thứ 11 trở đi**, Server & Database chặn (`CLASS_LIMIT_REACHED`) và gợi ý nâng cấp lên gói **Class Plus (`99.000đ/tháng`)** hoặc **Giáo Viên Pro (`299.000đ/tháng`)**. |
| **Tạo Học sinh & Cấp Tài Khoản Tự Động** | Trong từng lớp, giáo viên thêm từng em hoặc dán danh sách nhiều học sinh cùng lúc. Hệ thống tự động tạo tài khoản đăng nhập (`username` / mã học viên + mật khẩu tạm), hỗ trợ nút **Copy Thẻ Tài Khoản gửi Zalo** và nút **Đặt lại mật khẩu** khi học sinh quên. |
| **Cổng Học Sinh (`/student/dashboard`)** | Học sinh đăng nhập bằng tài khoản được cấp để xem: danh sách đề thầy/cô vừa giao (*Chưa nộp / Đã nộp / Đã có điểm*), kho lịch sử bài viết đã chữa và biểu đồ tiến bộ Band điểm cá nhân qua từng tuần. |
| **Thống Kê Lớp & Tiến Bộ Từng Học Sinh** | Vì mọi bài nộp gắn khóa ngoại `student_id` & `class_id`, Dashboard Giáo viên tự động tổng hợp: tỷ lệ nộp bài của từng lớp, danh sách em chưa nộp, điểm trung bình 4 tiêu chí (`TR`, `CC`, `LR`, `GRA`) và biểu đồ tiến bộ riêng của từng học sinh theo thời gian. |

---

## 2. Module A — Core AI Engine (Chấm IELTS Writing Multi-Agent)

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Pipeline 4 AI Agents chuyên biệt** | `Agent 1 (ocrAgent)` ➔ Chạy song song `Promise.all([Agent 2 (examinerAgent), Agent 3 (linguistAgent)])` ➔ `Agent 4 (parentReportAgent)` |
| **OCR Vở Viết Tay Nguyên Văn** | Sử dụng `gemini-2.5-flash` đọc chữ viết tay tiếng Anh theo chuẩn **Verbatim Transcription** (không tự sửa lỗi chính tả/ngữ pháp, giữ đúng chia đoạn). Trả `UNREADABLE_IMAGE` nếu ảnh quá mờ để không trừ oan lượt chấm. |
| **Chấm 4 Tiêu Chí Chuẩn IDP/BC** | Phân nhánh chặt chẽ **Task 1** (Task Achievement — bắt lỗi thiếu Overview/đưa ý kiến cá nhân) vs **Task 2** (Task Response — bắt lỗi thiếu vế đề bài, cảnh báo dưới 250 từ), chống chấm nương tay (*Anti-Inflation Rule*). |
| **Công thức Tính Overall Bằng Code** | Không để AI tự cộng điểm. Code TypeScript thực thi chuẩn quy tắc làm tròn `0.25 ➔ 0.5` và `0.75 ➔ 1.0` (`Math.round(((tr + cc + lr + gra) / 4) * 2) / 2`). |
| **Bắt Lỗi Inline Chính Xác Tuyệt Đối** | Sinh 8–18 chú thích (`GRAMMAR_ERROR`, `VOCAB_UPGRADE`, `COHERENCE_TIP`, `PRAISE`) với `exactQuote` dài 2–12 từ nguyên văn. Tầng hậu kiểm tự động loại bỏ các chú thích không khớp `essayText.includes(exactQuote)`. |
| **Bài Mẫu Nâng +1.0 Band & Top 5 Vocab** | Viết lại bài nâng khoảng +1.0 Band giữ nguyên 100% ý tưởng của học sinh, kèm tối đa 5 cụm từ học thuật có nghĩa tiếng Việt & ví dụ ngữ cảnh. |
| **Nhận Xét Phụ Huynh Tiếng Việt** | Tự động soạn 3 khối dễ hiểu cho cha mẹ VN: *Thái độ & Chuyên cần*, *Điểm sáng hôm nay*, *Mục tiêu tuần tới*. |
| **Chống Prompt Injection (Tầng 5)** | Bọc bài làm học sinh trong `<untrusted_student_essay>` sau khi khử thẻ giả mạo, khóa System Prompt bỏ qua mọi mệnh lệnh đổi điểm nằm trong bài viết. |

---

## 3. Module B — Teacher Co-Grader Studio (Bàn Duyệt Bài 30 Giây)

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Bố cục Split-Screen Desktop-First** | Cột trái 60% hiển thị đề bài thu gọn + bài viết (*Source Serif 4*, `17px`, `leading-[1.95]`); Cột phải 40% là bảng điều khiển 3 Tabs cuộn độc lập. |
| **Highlight 4 Màu An Toàn (Zero-XSS)** | Tách văn bản thành `TextSegment[]` (dùng `useMemo`) và render bằng JSX thuần (cấm `dangerouslySetInnerHTML`): Đỏ (Ngữ pháp), Vàng (Từ vựng), Xanh dương (Mạch văn), Xanh lá (Khen ngợi). |
| **Pop-up Duyệt Lỗi 1 Chạm** | Bấm cụm từ highlight để mở `AnnotationPopover` (neo `inline-block align-baseline`, không che `SiteHeader` `z-50`): thực hiện **✓ Giữ**, **✎ Sửa gợi ý/giải thích**, hoặc **✕ Bỏ qua**. |
| **Chỉnh Điểm 4 Tiêu Chí Thời Gian Thực** | Chọn nhanh Band điểm từng tiêu chí (`4.0`–`9.0`, bước `0.5`), tự động tính lại `Overall Band` tức thì cả ở Client lẫn Server. |
| **Xem & Sửa Trực Tiếp Thẻ Báo Cáo Zalo** | Chỉnh sửa 3 dòng nhận xét tiếng Việt gửi phụ huynh, xem thay đổi tức thì trên bản preview Thẻ `1080×1350px`. |
| **Lưu Bài Chấm & Đồng Bộ Hồ Sơ Học Sinh** | Nút **"Lưu bài chấm"** gọi `PATCH /api/submissions/[id]/approve`, lưu `teacherFinalJson` vào PostgreSQL thật (`TEACHER_APPROVED`), tự động cập nhật bảng điểm trong tài khoản Học sinh, cập nhật thống kê Lớp và mở khóa `/report/[public_report_slug]`. |

---

## 4. Module C — Student Exam Room (Xác Thực Tài Khoản) & Zalo Parent Card

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Phòng Thi Xác Thực Tài Khoản Học Sinh (`/exam/[slug]`)** | Yêu cầu học sinh đăng nhập bằng tài khoản do giáo viên tạo (nếu đã đăng nhập sẵn trên trình duyệt thì vào ngay). Tự động nhận diện `student_id` & `class_id`, tải đúng đề bài từ Supabase theo `share_slug` (kèm màn hình chờ loading mượt mà). |
| **Chống Gian Lận Client & Server** | Tắt chính tả (`spellCheck={false}`), tắt Grammarly (`data-gramm="false"`), chặn `onPaste` khi bật `strict_mode`, đếm số lần rời tab, đồng hồ đếm ngược tự nộp khi hết giờ, và **xác thực thời gian làm bài bằng HMAC-SHA256 trên Server**. |
| **Chuyển Đổi Gõ Máy / Chụp Ảnh OCR** | Hỗ trợ tải ảnh vở viết tay (kiểm tra Magic Bytes chỉ nhận PNG/JPEG/WebP ≤ 5MB, cấm `.svg`), trích xuất văn bản để học sinh rà soát trước khi nộp. |
| **Chống Mất Bài & Chống Đốt Credit** | Lưu bài ở trạng thái `SUBMITTED` trước khi trừ credit; khóa giới hạn số bài nộp mỗi học sinh/mỗi đề (`max_submissions`) và giới hạn tốc độ gửi theo IP. |
| **Xuất Ảnh Thẻ Báo Cáo Zalo (`1080×1350px`)** | Component `ZaloParentCard` chuẩn tỷ lệ `4:5` (540×675px nhân `pixelRatio: 2`), lazy-load `html-to-image`, hỗ trợ **Copy Ảnh trực tiếp vào Clipboard** và **Tải PNG**, xử lý tốt tên tiếng Việt dài không vỡ khung. |
| **Trang Báo Cáo Công Khai (`/report/[slug]`)** | Hiển thị bài chữa chi tiết đã duyệt, điểm số, bài mẫu nâng Band, Top 5 từ vựng và Thẻ Zalo; lọc sạch 100% PII (ẩn SĐT phụ huynh, email giáo viên, bản nháp chưa duyệt). |

---

## 5. Module D — Landing Demo, Auth, Dashboard & Mô Hình 3 Gói Giá (VietQR Tự Động)

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **Interactive Landing Demo (`/`)** | Giáo viên dán bài viết bất kỳ và trải nghiệm Bàn Duyệt Bài 30s + Thẻ Báo Cáo Zalo ngay tại trang chủ không cần đăng nhập (Rate limit 2 lần/IP/24h). |
| **Hệ Thống Đăng Nhập 2 Vai Trò (`/login`)** | Hỗ trợ tab **Giáo viên** (Email + Mật khẩu & Google OAuth, API `POST /api/auth/register` bypass lỗi SMTP 429, Real-time Inline Validation bắt domain `test1@g.com`, ô Nhập lại mật khẩu, nút Ẩn/Xem mật khẩu) và tab **Học sinh** (đăng nhập bằng tài khoản thầy/cô cấp). |
| **Teacher Dashboard (`/dashboard`)** | Hiển thị banner trạng thái kết nối DB Supabase; quản lý thương hiệu White-label; quản lý Lớp & Tài khoản Học sinh (hiển thị bộ đếm `X / 10 lớp` cho gói Free); tạo đề bài giao cho lớp; hàng đợi bài nộp & biểu đồ thống kê tiến bộ. |
| **Header Phân Quyền Thông Minh (`SiteHeader.tsx`)** | Cố định `z-50`, tự động hiển thị đúng ngữ cảnh cho từng vai trò (Giáo viên / Học sinh / Phụ huynh / Khách vãng lai). |

### Bảng Chi Tiết 3 Gói Cước & Tích Hợp Thanh Toán VietQR (`/dashboard/billing` & SePay Webhook)

| Gói cước | Mã gói | Mức giá | Hạn mức Lớp học | Hạn mức Chấm AI | Thời hạn & Quyền lợi |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **Gói Khởi Đầu (Free)** | `free` | **0đ** | Tối đa **10 lớp học** | Tặng **15 lượt** | Dùng miễn phí trọn đời cho giáo viên mới: tạo tối đa 10 lớp, tạo tài khoản học sinh, giao bài, thống kê cơ bản. |
| **Gói Class Plus** | `CLASS_PLUS_99K` | **99.000đ / tháng** | **Không giới hạn lớp** (từ lớp 11+) | Kết hợp mua thêm **Gói Lẻ AI** | Dành cho giáo viên/trung tâm dạy >10 lớp muốn mở rộng quản lý lớp & thống kê, mua lượt AI linh hoạt khi cần. |
| **Gói Nạp Lẻ AI (Add-on)** | `PACK_149K` | **149.000đ / gói** | Giữ theo gói lớp hiện tại | **+60 lượt chấm AI** | **Không hết hạn**, cộng dồn vào `credits_remaining`, dùng được cho cả tài khoản Free lẫn Class Plus. |
| **Gói Giáo Viên Pro (All-in-One)** | `PRO_299K` | **299.000đ / tháng** | **Không giới hạn lớp** (từ lớp 11+) | **+250 lượt chấm AI / tháng** | Gói toàn diện nhất: Không giới hạn lớp + 250 lượt AI/tháng + **100% White-Label Logo & Màu riêng** + Báo cáo lớp nâng cao. |

- **Thanh toán tự động:** Tạo mã VietQR động kèm nội dung chuyển khoản định danh `CG[A-F0-9]{8}` ➔ Webhook SePay (`POST /api/webhooks/sepay`) xác thực chữ ký hằng thời gian (`crypto.timingSafeEqual`) và gọi RPC nguyên tử `process_sepay_webhook_atomic` tự động kích hoạt đúng gói (`99K` / `149K` / `299K`) chống cộng tiền 2 lần.
