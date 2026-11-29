# 19. Quyết Định Sản Phẩm V2: Tài Khoản Học Sinh Do Giáo Viên Tạo & Gói Quản Lý Lớp (>10 Lớp) (2026-11-29)

Founder chốt 2 nâng cấp chiến lược giúp CoGrade.vn chuyển từ công cụ chấm bài đơn lẻ thành **Nền tảng Quản lý Lớp & Trợ giảng IELTS Writing khép kín**, tối ưu hóa thống kê tiến bộ học viên và mở rộng doanh thu định kỳ (MRR).

---

## 1. Chuyển Đổi Phòng Thi Sang Mô Hình Tài Khoản Học Sinh (Teacher-Provisioned Student Accounts)
- **Lý do chuyển đổi:** Mô hình cũ (*vào link 1 chạm chỉ nhập tên*) dễ gây trùng/sai tên học sinh, không gom được lịch sử làm bài và khó thống kê tiến bộ của từng em theo thời gian.
- **Luồng nghiệp vụ chuẩn V2:**
  1. **Giáo viên tạo Lớp học (`classes`):** VD: *IELTS Master K14*, *Pre-IELTS Tối 2-4-6*.
  2. **Giáo viên tạo Học sinh (`students`) trong lớp:** Nhập danh sách tên học sinh (từng em hoặc nhập nhanh nhiều em), hệ thống tự động tạo **Tài khoản đăng nhập riêng cho từng học sinh** (gồm mã/tên đăng nhập + mật khẩu tạm kèm nút *Copy Thẻ Tài Khoản gửi Zalo*, hỗ trợ đổi mật khẩu sau khi đăng nhập).
  3. **Học sinh đăng nhập (`/login` tab Học sinh hoặc `/student/login`):**
     - Truy cập **Cổng Học sinh (`/student/dashboard`)** xem danh sách bài tập được giao trong lớp, lịch sử bài đã nộp, biểu đồ tiến bộ Band điểm và link bài chữa chi tiết.
     - Vào phòng thi chống gian lận (`/exam/[slug]`): Bắt buộc có phiên đăng nhập học sinh hợp lệ (nếu đã đăng nhập sẵn trên trình duyệt thì mở đề làm bài ngay).
  4. **Thống kê chính xác cho Giáo viên (`/dashboard`):**
     - Mọi bài nộp (`submissions`) gắn chặt khóa ngoại `student_id` và `class_id`.
     - Giáo viên theo dõi tức thì: Ai đã nộp / Ai chưa nộp trong lớp, điểm trung bình lớp, biểu đồ tiến bộ Band điểm từng học sinh qua từng tuần/tháng.
- **Yêu cầu CSDL & Bảo mật bổ sung (Migration `002` dự kiến):**
  - Bổ sung liên kết tài khoản học sinh (`students.auth_user_id`, `students.username`, `students.must_change_password`) và phân biệt vai trò (`teacher` vs `student`).
  - Cập nhật RLS trên `assignments` & `submissions`: Học sinh chỉ được xem đề thuộc lớp mình đang học (`class_id`) và chỉ được xem/nộp bài của chính `student_id` của mình (chống IDOR Tầng 3).

---

## 2. Cấu Trúc 3 Gói Cước Rõ Ràng (Quản Lý Lớp Học >10 Lớp + Lượt Chấm AI)

| Gói cước | Giá | Hạn mức Lớp học | Hạn mức Chấm AI | Quyền lợi nổi bật |
| :--- | :--- | :--- | :--- | :--- |
| **1. Gói Khởi Đầu (Free)** | **0đ** | Tối đa **10 lớp học** | Tặng **15 lượt** dùng thử | Tạo lớp, tạo tài khoản học sinh, giao bài, thống kê tiến bộ cơ bản, xuất Thẻ Zalo. |
| **2. Gói Class Plus** *(+ Nạp lẻ AI)* | **99.000đ / tháng** *(Lẻ AI: 149.000đ / 60 bài)* | **Không giới hạn lớp học** (từ lớp 11+) | Dùng lượt có sẵn hoặc mua thêm **Gói Lẻ AI 149k/60 bài** (không hết hạn) | Mở khóa từ lớp thứ 11 trở lên, quản lý danh sách học sinh & thống kê tiến bộ nhiều lớp linh hoạt. |
| **3. Gói Giáo Viên Pro (All-in-One)** | **299.000đ / tháng** | **Không giới hạn lớp học** (từ lớp 11+) | **250 lượt chấm AI / tháng** | Trọn gói cao cấp nhất: Không giới hạn lớp + 250 bài AI/tháng + **100% White-Label** (Logo & Màu thương hiệu riêng, bỏ dấu ấn CoGrade) + Báo cáo lớp nâng cao. |

- **Quy tắc khóa Quota Lớp học phía Server & Database (Tầng 6):**
  - Khi giáo viên bấm *Tạo Lớp Mới*, Server & Database kiểm tra `COUNT(classes WHERE teacher_id = auth.uid() AND is_archived = false)`:
    - Nếu `plan_tier === 'free'` và số lớp hiện tại `>= 10` ➔ Chặn tạo lớp thứ 11 (`CLASS_LIMIT_REACHED`) và hiển thị lời mời nâng cấp lên **Class Plus (99k/tháng)** hoặc **Pro (299k/tháng)** qua VietQR.
    - Nếu `plan_tier` là `'class_plus'` hoặc `'pro'` (còn hạn `plan_expires_at > now()`) ➔ Cho phép tạo không giới hạn lớp học.
  - Webhook SePay (`process_sepay_webhook_atomic`) hỗ trợ nhận diện đủ 3 mức chuyển khoản tự động: `99.000đ` (`CLASS_PLUS_99K`), `149.000đ` (`PACK_149K`), và `299.000đ` (`PRO_299K`).
