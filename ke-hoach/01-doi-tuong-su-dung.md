# 01. Đối Tượng Sử Dụng & Ma Trận Phân Quyền — CoGrade.vn (V2)

Tài liệu này phân tích chi tiết 3 nhóm đối tượng sử dụng của nền tảng **CoGrade.vn**, nỗi đau thực tế tại thị trường Việt Nam, giá trị cốt lõi mang lại và phân quyền giao diện (`Role-Aware UI`) theo mô hình **Quản lý Lớp & Tài khoản Học sinh (V2)**.

---

## 1. Chân Dung 3 Nhóm Đối Tượng Sử Dụng

### 👩‍🏫 Nhóm 1: Giáo viên IELTS Độc Lập & Chủ Lớp Luyện Thi Nhỏ/Vừa (Khách hàng chính — Prosumer)
- **Đặc điểm:**
  - Giáo viên IELTS Band 7.5–8.5 dạy kèm riêng, dạy lớp online/offline hoặc điều hành trung tâm quy mô nhỏ/vừa (từ vài lớp đến 10–30+ lớp, 15–300 học viên).
  - Giao bài tập Writing định kỳ theo từng lớp, cần theo dõi sát tỷ lệ nộp bài và tiến bộ điểm số từng học viên.
  - Cần giữ hình ảnh chuyên nghiệp, tận tâm trước phụ huynh để tăng tỷ lệ tái đăng ký và giới thiệu học viên mới.
- **Nỗi đau (Pain Points):**
  1. **Quá tải chấm bài:** Chấm kỹ 1 bài Writing theo 4 tiêu chí IDP/BC (sửa lỗi ngữ pháp, gợi ý từ vựng, viết lại mẫu Band +1.0) mất 20–30 phút ➔ cuối tuần tồn đọng hàng chục bài.
  2. **Khó thống kê nếu học sinh chỉ gõ tên tự do:** Học sinh gõ lệch tên/thiếu dấu (VD: *"Quan"*, *"Minh Quân"*, *"Nguyễn Minh Quân"*) khiến giáo viên không gom được lịch sử làm bài và không biết ai chưa nộp bài trong lớp.
  3. **Áp lực báo cáo phụ huynh:** Phụ huynh thường nhắn Zalo hỏi tiến độ con, nhưng thầy/cô không đủ thời gian tổng hợp cho từng gia đình.
  4. **Học sinh gian lận khi làm bài ở nhà:** Tự bật Grammarly sửa chính tả hoặc copy đoạn văn từ ChatGPT.
  5. **Ngại công cụ gắn mác "AI":** Nếu phiếu điểm hiện chữ "Chấm bởi AI", phụ huynh dễ nghĩ giáo viên không tự chấm bài.
- **Giải pháp CoGrade.vn (V2):**
  - **Quản lý Lớp & Tài khoản Học sinh khép kín:** Tạo tối đa **10 lớp miễn phí** (từ lớp 11+ nâng cấp gói **Class Plus 99k/tháng** hoặc **Pro 299k/tháng**), tạo học sinh trong lớp tự sinh tài khoản đăng nhập ➔ thống kê chính xác 100% tỷ lệ nộp bài, điểm trung bình lớp và biểu đồ tiến bộ từng em.
  - **Bàn Duyệt Bài 30 Giây (Co-Grader):** Hệ thống gạch chân sẵn lỗi 4 màu, giáo viên bấm `Giữ / Sửa / Bỏ qua` và điều chỉnh Band điểm.
  - **White-Label 100% & Báo cáo Zalo 1 chạm:** Mang hoàn toàn Tên lớp, Logo và Màu thương hiệu của Giáo viên; xuất ảnh dọc `1080×1350px` gửi thẳng vào Zalo.

---

### 🧑‍🎓 Nhóm 2: Học Sinh Luyện Thi IELTS Writing (Sở hữu Tài khoản do Giáo viên tạo)
- **Đặc điểm:**
  - Học sinh THCS, THPT và sinh viên đại học đang luyện IELTS Academic Task 1 & Task 2 theo lớp học của thầy/cô.
  - Thói quen làm bài linh hoạt: gõ máy tính (luyện thi Computer-delivered IELTS) hoặc viết tay ra giấy vở rồi chụp ảnh nộp.
- **Nỗi đau (Pain Points):**
  1. Tự đăng ký tài khoản ở các nền tảng LMS cồng kềnh dễ bỏ ngang; nhưng nếu không có tài khoản thì bài làm cũ và điểm số bị trôi mất trên Zalo, không theo dõi được mình có tiến bộ hay không.
  2. Phải đợi nhiều ngày mới nhận bài chữa; file Word/PDF nhiều comment đỏ chi chít rất khó xem trên điện thoại.
  3. Không biết cách nâng cấp chính ý tưởng của mình lên thêm +1.0 Band.
- **Giải pháp CoGrade.vn (V2):**
  - **Tài khoản tạo sẵn bởi Giáo viên (Zero-Friction Onboarding):** Thầy/Cô tạo sẵn tài khoản trong lớp và gửi thẻ thông tin đăng nhập qua Zalo — học sinh chỉ việc đăng nhập là vào học ngay.
  - **Cổng Học Sinh (`/student/dashboard`) & Phòng Thi Chống Gian Lận (`/exam/[slug]`):** Xem danh sách bài tập được giao của lớp, làm bài bằng gõ máy hoặc chụp ảnh vở viết tay (OCR), lưu toàn bộ lịch sử bài nộp & biểu đồ tiến bộ Band điểm vào tài khoản cá nhân.
  - **Bài chữa trực quan dễ học (`/report/[slug]`):** Tô màu 4 nhóm rõ ràng, giải thích bằng tiếng Việt ngắn gọn, bài mẫu nâng +1.0 Band giữ nguyên luận điểm của chính học sinh và Top 5 từ vựng học thuật.

---

### 👨‍👩‍👧 Nhóm 3: Phụ Huynh Học Sinh Việt Nam (Người thụ hưởng báo cáo qua Zalo)
- **Đặc điểm:**
  - Cha mẹ trực tiếp đóng học phí, sử dụng Zalo hàng ngày, đa số không rành tiếng Anh học thuật hay thuật ngữ chấm thi (*Task Response*, *Lexical Resource*, *Cohesion*).
- **Nỗi đau (Pain Points):**
  - Không nắm được con có nộp bài đầy đủ, chăm chỉ hay không và tiến bộ theo từng tuần ra sao.
  - Xem bảng điểm tiếng Anh đầy chữ chuyên ngành không hiểu con đang mạnh/yếu chỗ nào.
- **Giải pháp CoGrade.vn:**
  - Nhận trực tiếp **Ảnh Thẻ Báo Cáo tỷ lệ 4:5 (`1080×1350px`)** trong khung chat Zalo — chữ to, rõ dấu tiếng Việt, xem trọn vẹn trên điện thoại không cần bấm link lạ.
  - Nội dung 3 khối đời thường dễ hiểu: **Thái độ & Chuyên cần**, **Điểm sáng hôm nay**, và **Mục tiêu tuần tới**.

---

## 2. Ma Trận Phân Quyền & Trải Nghiệm Giao Diện (`Role-Aware UI` — V2)

| Phạm vi / Route | Giáo viên (`/dashboard/**`) | Học sinh (`/student/**`, `/exam/[slug]`) | Phụ huynh xem báo cáo (`/report/[slug]`) | Khách vãng lai (`/`) |
| :--- | :---: | :---: | :---: | :---: |
| **Xác thực tài khoản** | Đăng ký / Đăng nhập Email hoặc Google OAuth (`/login`) | **Đăng nhập bắt buộc** bằng tài khoản do Giáo viên cấp (`/login` tab Học sinh hoặc `/student/login`) | Không cần tài khoản (mở link công khai đã mã hóa slug) | Không cần tài khoản |
| **Header điều hướng (`SiteHeader.tsx`)** | Menu đầy đủ: `Tổng quan`, `Lớp học`, `Bàn duyệt bài 30s`, `Nạp lượt & Gói` | Ẩn 100% menu giáo viên; hiển thị Cổng Học Sinh hoặc huy hiệu *"Phòng Thi IELTS Writing Trực Tuyến"* | Ẩn 100% menu giáo viên; chỉ hiện huy hiệu *"Phiếu Báo Cáo Kết Quả"* | Menu sản phẩm (`Tính năng`, `Chấm thử 30s`, `Bảng giá`) + nút **`Dành cho Giáo viên`** |
| **Quản lý Lớp & Học sinh** | Tạo lớp (`<= 10` lớp Free; không giới hạn ở Class Plus/Pro), tạo & cấp lại mật khẩu tài khoản học sinh | Chỉ xem thông tin lớp mình đang học và đổi mật khẩu cá nhân | Không | Không |
| **Quyền làm bài & xem điểm** | Duyệt bài 30s, chỉnh điểm, xem thống kê toàn lớp & từng em (RLS theo `teacher_id`) | Chỉ thấy đề của lớp mình, nộp bài gắn `student_id` & xem lịch sử điểm của chính mình (RLS theo `student_auth_id`) | Chỉ xem duy nhất bài đã được Giáo viên duyệt (`TEACHER_APPROVED`) | Chỉ trải nghiệm Demo trang chủ |
| **Bảo vệ Dữ liệu cá nhân (PII)** | Toàn quyền quản lý trong vùng bảo mật | Không thấy điểm hay bài của bạn khác trong lớp | Lọc sạch `parent_phone`, email giáo viên & `ai_draft_json` chưa duyệt | Không có PII |
