# CoGrade.vn — Kế Hoạch Tổng Thể & Tài Liệu Kiến Trúc Sản Phẩm (V2)

> **Nền tảng Quản lý Lớp học, Trợ giảng Chấm IELTS Writing 30 Giây & Xuất Thẻ Báo Cáo Zalo White-Label 100% dành cho Giáo viên và Lớp luyện thi IELTS tại Việt Nam.**

Repository này lưu trữ trọn bộ **Bản Kế Hoạch Sản Phẩm (V2)**, **Sơ đồ Luồng sử dụng (User Flows & System Flows)**, **Kiến trúc Công nghệ (Tech Stack)**, **Tiêu chuẩn Bảo mật 12 Tầng**, **Tiêu chuẩn Hiệu năng 7 Tầng**, cùng toàn bộ hệ thống ghi chú quy hoạch (`ghi-chu/`) và tài liệu thực thi (`docs/`) của dự án **CoGrade.vn**.

---

## 🗺️ Mục Lục Tài Liệu Nhanh

### 1. Bản Kế Hoạch Tổng Thể (Đọc đầu tiên)
- **[KE_HOACH_TONG_THE.md](KE_HOACH_TONG_THE.md)**: Tổng hợp toàn diện 5 trụ cột (Đối tượng sử dụng • Chức năng & Tính năng • Flow sử dụng • Tổng hợp `ghi-chu/` • Công nghệ sử dụng & Mô hình gói giá V2).

### 2. Bộ Tài Liệu Kế Hoạch Chuyên Sâu (`ke-hoach/`)
| STT | Tài liệu | Nội dung chính |
| :--- | :--- | :--- |
| 01 | [01-doi-tuong-su-dung.md](ke-hoach/01-doi-tuong-su-dung.md) | Phân tích 3 nhóm đối tượng (Giáo viên IELTS, Học sinh có tài khoản do Giáo viên cấp, Phụ huynh VN), nỗi đau, giá trị cốt lõi & ma trận phân quyền |
| 02 | [02-chuc-nang-va-tinh-nang.md](ke-hoach/02-chuc-nang-va-tinh-nang.md) | Đặc tả chi tiết tất cả chức năng & tính năng: Quản lý Lớp & Tài khoản Học sinh, 4 Module (A, B, C, D), Thống kê tiến bộ & Cấu trúc 3 gói giá Free / Class Plus 99k (+ Lẻ AI 149k) / Pro 299k |
| 03 | [03-flow-su-dung.md](ke-hoach/03-flow-su-dung.md) | Toàn bộ luồng nghiệp vụ & luồng hệ thống kèm sơ đồ Mermaid (Tạo Lớp & Cấp tài khoản Học sinh, Học sinh đăng nhập làm bài, AI 4-Agent, Thống kê lớp & Thanh toán VietQR 3 gói) |
| 04 | [04-cong-nghe-su-dung.md](ke-hoach/04-cong-nghe-su-dung.md) | Chi tiết Tech Stack (Next.js 15, Supabase, Vercel AI SDK, html-to-image, SePay), Kiến trúc CSDL & Quota Lớp học, Bảo mật 12 Tầng & Hiệu năng 7 Tầng |
| 05 | [05-tong-hop-ghi-chu.md](ke-hoach/05-tong-hop-ghi-chu.md) | Danh mục & tóm tắt đầy đủ toàn bộ 19 file trong `ghi-chu/` và 4 tài liệu thiết kế trong `docs/` |

### 3. Hệ Thống Bộ Nhớ & Đặc Tả Chi Tiết
- **[ghi-chu/muc-luc.md](ghi-chu/muc-luc.md)**: Mục lục toàn bộ 19 file ghi chú quy hoạch, đặc tả BA, kiểm toán bảo mật và quyết định sản phẩm V2.
- **[dang-lam.md](dang-lam.md)**: Nhật ký trạng thái hoàn thiện các hạng mục MVP & lộ trình triển khai V2.
- **[docs/MASTER_BLUEPRINT.md](docs/MASTER_BLUEPRINT.md)**: Bản thiết kế tổng thể ban đầu (Master Blueprint) cho toàn hệ thống.
- **[docs/UI_UX_DESIGN_SYSTEM.md](docs/UI_UX_DESIGN_SYSTEM.md)**: Hệ thống thiết kế *Academic Editorial Trust* & thông số Thẻ Báo Cáo Zalo `1080×1350px`.
- **[docs/AI_PROMPTS_AND_IELTS_RUBRIC.md](docs/AI_PROMPTS_AND_IELTS_RUBRIC.md)**: Khung chấm IELTS IDP/BC, công thức làm tròn Overall và bộ prompt 4 AI Agents.
- **[docs/API_AND_ENV_SPEC.md](docs/API_AND_ENV_SPEC.md)**: Hợp đồng API Routes, Rate Limits, Error Masking & quy tắc biến môi trường.

---

## 🎯 Tóm Tắt Giá Trị Cốt Lõi (Phiên Bản V2)

```mermaid
flowchart LR
    C["Giáo viên tạo Lớp<br/>& cấp tài khoản Học sinh"] --> L["Giao đề thi cho Lớp<br/>(/exam/slug)"]
    L --> S["Học sinh đăng nhập làm bài<br/>(Gõ chống Paste / Chụp ảnh OCR)"]
    S --> AI["4 AI Agents chấm nháp<br/>(Chuẩn IDP/BC + Bắt lỗi Inline)"]
    AI --> G["Bàn Duyệt Bài 30 Giây<br/>& Thống kê tiến bộ theo Lớp/Học sinh"]
    G --> P["Xuất Thẻ Zalo 1080x1350<br/>(White-label 100% tên lớp Thầy/Cô)"]
    G --> R["Lưu vào tài khoản Học sinh<br/>(/student/dashboard & /report/slug)"]
```

- **Thị trường mục tiêu:** Giáo viên IELTS tự do & Lớp luyện thi nhỏ/vừa tại Việt Nam (Prosumer).
- **Lợi thế khác biệt:**
  - **Quản lý Lớp & Tài khoản Học sinh khép kín:** Giáo viên tạo Lớp và tạo tài khoản đăng nhập riêng cho từng em ➔ bài làm lưu thẳng vào hồ sơ học sinh giúp thống kê tỷ lệ nộp bài và biểu đồ tiến bộ Band điểm chính xác 100%.
  - **White-label 100%:** Tuyệt đối không hiện nhãn "AI" trên màn hình học sinh/phụ huynh + **Thẻ Báo Cáo Zalo Tiếng Việt tỷ lệ 4:5** tôn vinh uy tín lớp học.
- **Mô hình doanh thu 3 gói rõ ràng (VietQR + SePay Webhook tự động):**
  1. **Free (`0đ`):** Miễn phí tối đa **10 lớp học** + tặng **15 lượt chấm AI** dùng thử.
  2. **Class Plus (`99.000đ / tháng`) + Nạp lẻ AI (`149.000đ / 60 bài`, không hết hạn):** Mở khóa **từ lớp thứ 11 trở lên (Không giới hạn lớp)** và mua thêm lượt AI linh hoạt.
  3. **Giáo Viên Pro — All-in-One (`299.000đ / tháng`):** **Không giới hạn lớp học (11+)** + **250 lượt chấm AI/tháng** + **100% White-Label Logo/Màu thương hiệu riêng**.
