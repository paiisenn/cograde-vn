# 01. Đối Tượng Sử Dụng & Ma Trận Phân Quyền — CoGrade.vn

Tài liệu này phân tích chi tiết 3 nhóm đối tượng sử dụng của nền tảng **CoGrade.vn**, nỗi đau thực tế tại thị trường Việt Nam, giá trị cốt lõi mang lại và phân quyền giao diện (`Role-Aware UI`).

---

## 1. Chân Dung 3 Nhóm Đối Tượng Sử Dụng

### 👩‍🏫 Nhóm 1: Giáo viên IELTS Độc Lập & Chủ Lớp Luyện Thi Nhỏ (Khách hàng chính — Prosumer)
- **Đặc điểm:**
  - Giáo viên IELTS Band 7.5–8.5 dạy lớp kèm riêng hoặc trung tâm nhỏ (quy mô 15–120 học viên/tháng).
  - Giao bài tập Writing qua nhóm Zalo lớp, chấm bài tập trung vào buổi tối và cuối tuần.
  - Cần giữ hình ảnh chuyên nghiệp, tận tâm trước phụ huynh để tăng tỷ lệ tái đăng ký và giới thiệu học viên mới (Word-of-Mouth).
- **Nỗi đau (Pain Points):**
  1. **Quá tải chấm bài:** Chấm kỹ 1 bài Writing theo 4 tiêu chí IDP/BC (sửa lỗi ngữ pháp, gợi ý từ vựng, viết lại mẫu Band +1.0) mất 20–30 phút ➔ 20 bài cuối tuần ngốn trọn 8–10 tiếng.
  2. **Áp lực báo cáo phụ huynh:** Phụ huynh thường nhắn Zalo hỏi thăm tiến độ con, nhưng thầy/cô không có thời gian tóm tắt từng em bằng ngôn ngữ dễ hiểu.
  3. **Học sinh gian lận khi làm bài ở nhà:** Tự bật Grammarly sửa chính tả hoặc copy đoạn văn từ ChatGPT.
  4. **Ngại công cụ gắn mác "AI":** Nếu phiếu điểm hiện chữ "Chấm bởi AI", phụ huynh dễ nghĩ giáo viên không tự chấm bài.
- **Giải pháp CoGrade.vn:**
  - **Bàn Duyệt Bài 30 Giây (Co-Grader):** Hệ thống gạch chân sẵn lỗi 4 màu, giáo viên chỉ việc bấm `Giữ / Sửa / Bỏ qua` và điều chỉnh Band điểm ➔ toàn quyền kiểm soát chuyên môn.
  - **White-Label 100%:** Toàn bộ Phòng thi, Trang bài chữa và Thẻ Báo Cáo Zalo chỉ mang **Tên lớp, Logo và Màu thương hiệu riêng** của Giáo viên.
  - **Chăm sóc phụ huynh 1 chạm:** Xuất ảnh dọc `1080×1350px` copy thẳng vào Zalo trong 2 giây.

---

### 🧑‍🎓 Nhóm 2: Học Sinh Luyện Thi IELTS Writing (Người dùng không cần tài khoản)
- **Đặc điểm:**
  - Học sinh THCS, THPT và sinh viên đại học đang luyện IELTS Academic Task 1 & Task 2.
  - Thói quen làm bài linh hoạt: một số gõ máy tính (luyện thi Computer-delivered IELTS), nhiều em vẫn viết tay ra vở rồi chụp ảnh nộp cho giáo viên.
- **Nỗi đau (Pain Points):**
  1. Lười tạo tài khoản, hay quên mật khẩu ở các hệ thống LMS cồng kềnh.
  2. Phải đợi 3–5 ngày mới nhận được bài chữa; khi nhận file Word/PDF nhiều comment đỏ chi chít rất khó xem trên điện thoại.
  3. Khó hiểu vì sao mình bị Band 5.5 và không biết cách nâng chính ý tưởng của mình lên Band 6.5–7.0.
- **Giải pháp CoGrade.vn:**
  - **Vào thi 1 chạm không cần tài khoản:** Bấm link `/exam/[slug]`, nhập họ tên và bắt đầu làm bài ngay.
  - **Hỗ trợ cả Gõ máy & Chụp ảnh vở viết tay (OCR):** Chuyển chữ viết tay thành văn bản nguyên văn để học sinh rà soát trước khi nộp.
  - **Bài chữa trực quan dễ học (`/report/[slug]`):** Tô màu 4 nhóm rõ ràng, giải thích bằng tiếng Việt ngắn gọn, kèm **Bài mẫu nâng +1.0 Band giữ nguyên luận điểm của chính học sinh** và **Top 5 từ vựng học thuật**.

---

### 👨‍👩‍👧 Nhóm 3: Phụ Huynh Học Sinh Việt Nam (Người thụ hưởng báo cáo qua Zalo)
- **Đặc điểm:**
  - Cha mẹ trực tiếp đóng học phí, sử dụng Zalo là kênh liên lạc chính với giáo viên.
  - Phần lớn không rành tiếng Anh học thuật hay các thuật ngữ chấm thi (*Task Response*, *Lexical Resource*, *Cohesion*).
- **Nỗi đau (Pain Points):**
  - Không nắm được con có nộp bài đầy đủ và viết nghiêm túc hay không.
  - Xem bảng điểm tiếng Anh đầy chữ chuyên ngành không hiểu con đang mạnh điểm nào, yếu chỗ nào.
- **Giải pháp CoGrade.vn:**
  - Nhận trực tiếp **Ảnh Thẻ Báo Cáo tỷ lệ 4:5 (`1080×1350px`)** trong khung chat Zalo — chữ to, rõ dấu tiếng Việt, xem trọn vẹn trên màn hình điện thoại không cần bấm link lạ.
  - Nội dung 3 khối dễ hiểu: **Thái độ & Chuyên cần**, **Điểm sáng hôm nay**, và **Mục tiêu tuần tới**.

---

## 2. Ma Trận Phân Quyền & Trải Nghiệm Giao Diện (`Role-Aware UI`)

| Phạm vi / Route | Giáo viên (`/dashboard/**`) | Học sinh (`/exam/[slug]`) | Phụ huynh / Học sinh xem điểm (`/report/[slug]`) | Khách vãng lai (`/`) |
| :--- | :---: | :---: | :---: | :---: |
| **Yêu cầu đăng nhập** | Có (`/login` — Email/Google) *(hỗ trợ chế độ test nhanh Hybrid)* | Không cần tài khoản | Không cần tài khoản | Không cần tài khoản |
| **Header điều hướng (`SiteHeader.tsx`)** | Menu đầy đủ: `Tổng quan`, `Bàn duyệt bài 30s`, `Nạp lượt chấm` | Ẩn 100% menu giáo viên; chỉ hiện huy hiệu *"Phòng Thi IELTS Writing Trực Tuyến"* | Ẩn 100% menu giáo viên; chỉ hiện huy hiệu *"Phiếu Báo Cáo Kết Quả"* | Menu sản phẩm (`Tính năng`, `Chấm thử 30s`, `Bảng giá`) + nút **`Dành cho Giáo viên`** |
| **Quyền tạo đề & cấu hình thương hiệu** | Toàn quyền (RLS theo `auth.uid()`) | Không | Không | Chỉ trải nghiệm Demo |
| **Quyền xem & duyệt bài chấm** | Chỉ bài thuộc lớp của mình (RLS) | Chỉ làm và nộp bài của mình | Chỉ xem duy nhất bài đã được Giáo viên duyệt (`TEACHER_APPROVED`) | Chỉ xem bài Demo trên trang chủ |
| **Dữ liệu cá nhân (PII)** | Quản lý trong khu vực bảo mật | Không lộ danh sách lớp | Lọc sạch `parent_phone`, email giáo viên & `ai_draft_json` chưa duyệt | Không có PII |
