# CoGrade.vn — Kế Hoạch Tổng Thể & Tài Liệu Kiến Trúc Sản Phẩm

> **Trợ giảng chấm IELTS Writing 30 giây & Xuất Thẻ Báo Cáo Zalo White-Label 100% dành cho Giáo viên và Lớp luyện thi IELTS tại Việt Nam.**

Repository này lưu trữ trọn bộ **Bản Kế Hoạch Sản Phẩm**, **Sơ đồ Luồng sử dụng (User Flows & System Flows)**, **Kiến trúc Công nghệ (Tech Stack)**, **Tiêu chuẩn Bảo mật 12 Tầng**, **Tiêu chuẩn Hiệu năng 7 Tầng**, cùng toàn bộ hệ thống ghi chú quy hoạch (`ghi-chu/`) và tài liệu thực thi (`docs/`) của dự án **CoGrade.vn**.

---

## 🗺️ Mục Lục Tài Liệu Nhanh

### 1. Bản Kế Hoạch Tổng Thể (Đọc đầu tiên)
- **[KE_HOACH_TONG_THE.md](KE_HOACH_TONG_THE.md)**: Tổng hợp toàn diện 5 trụ cột (Đối tượng sử dụng • Chức năng & Tính năng • Flow sử dụng • Tổng hợp `ghi-chu/` • Công nghệ sử dụng & Lộ trình).

### 2. Bộ Tài Liệu Kế Hoạch Chuyên Sâu (`ke-hoach/`)
| STT | Tài liệu | Nội dung chính |
| :--- | :--- | :--- |
| 01 | [01-doi-tuong-su-dung.md](ke-hoach/01-doi-tuong-su-dung.md) | Phân tích 3 nhóm đối tượng (Giáo viên IELTS, Học sinh, Phụ huynh VN), nỗi đau, giá trị cốt lõi & ma trận phân quyền |
| 02 | [02-chuc-nang-va-tinh-nang.md](ke-hoach/02-chuc-nang-va-tinh-nang.md) | Đặc tả chi tiết tất cả chức năng & tính năng trên 4 Module (A, B, C, D), Auth, Real-DB & Mô hình gói giá 149k/299k |
| 03 | [03-flow-su-dung.md](ke-hoach/03-flow-su-dung.md) | Toàn bộ luồng nghiệp vụ & luồng hệ thống kèm sơ đồ Mermaid (Giáo viên, Học sinh, Phụ huynh, AI 4-Agent, VietQR) |
| 04 | [04-cong-nghe-su-dung.md](ke-hoach/04-cong-nghe-su-dung.md) | Chi tiết Tech Stack (Next.js 15, Supabase, Vercel AI SDK, html-to-image, SePay), Bảo mật 12 Tầng & Hiệu năng 7 Tầng |
| 05 | [05-tong-hop-ghi-chu.md](ke-hoach/05-tong-hop-ghi-chu.md) | Danh mục & tóm tắt đầy đủ toàn bộ 18 file trong `ghi-chu/` và 3 tài liệu thiết kế trong `docs/` |

### 3. Hệ Thống Bộ Nhớ & Đặc Tả Chi Tiết
- **[ghi-chu/muc-luc.md](ghi-chu/muc-luc.md)**: Mục lục toàn bộ 18 file ghi chú quy hoạch, đặc tả BA và kiểm toán bảo mật của dự án.
- **[dang-lam.md](dang-lam.md)**: Nhật ký trạng thái hoàn thiện các hạng mục MVP & nâng cấp.
- **[docs/MASTER_BLUEPRINT.md](docs/MASTER_BLUEPRINT.md)**: Bản thiết kế tổng thể ban đầu (Master Blueprint) cho toàn hệ thống.
- **[docs/UI_UX_DESIGN_SYSTEM.md](docs/UI_UX_DESIGN_SYSTEM.md)**: Hệ thống thiết kế *Academic Editorial Trust* & thông số Thẻ Báo Cáo Zalo `1080×1350px`.
- **[docs/AI_PROMPTS_AND_IELTS_RUBRIC.md](docs/AI_PROMPTS_AND_IELTS_RUBRIC.md)**: Khung chấm IELTS IDP/BC, công thức làm tròn Overall và bộ prompt 4 AI Agents.
- **[docs/API_AND_ENV_SPEC.md](docs/API_AND_ENV_SPEC.md)**: Hợp đồng API Routes, Rate Limits, Error Masking & quy tắc biến môi trường.

---

## 🎯 Tóm Tắt Giá Trị Cốt Lõi

```mermaid
flowchart LR
    T["Giáo viên tạo đề<br/>(15 giây)"] --> L["Gửi link /exam/slug<br/>cho lớp qua Zalo"]
    L --> S["Học sinh làm bài<br/>(Gõ chống Paste / Chụp ảnh OCR)"]
    S --> AI["4 AI Agents chấm nháp<br/>(Chuẩn IDP/BC + Bắt lỗi Inline)"]
    AI --> G["Bàn Duyệt Bài 30 Giây<br/>(Giữ / Sửa / Bỏ qua + Chỉnh Band)"]
    G --> P["Xuất Thẻ Zalo 1080x1350<br/>(White-label 100% tên lớp Thầy/Cô)"]
    G --> R["Link bài chữa chi tiết<br/>(/report/slug cho học sinh)"]
```

- **Thị trường mục tiêu:** Giáo viên IELTS tự do & Lớp luyện thi nhỏ tại Việt Nam (Prosumer).
- **Lợi thế khác biệt:** **White-label 100%** (tuyệt đối không hiện nhãn "AI" trên màn hình học sinh/phụ huynh) + **Thẻ Báo Cáo Zalo Tiếng Việt tỷ lệ 4:5** tôn vinh uy tín lớp học của Giáo viên.
- **Mô hình doanh thu:** Tặng sẵn **15 lượt chấm miễn phí** ➔ Gói nạp lẻ **149.000đ / 60 bài** (không hết hạn) ➔ Gói Giáo viên Pro **299.000đ / tháng** (250 bài + gắn Logo/Màu thương hiệu riêng), kích hoạt tự động qua **VietQR + SePay Webhook**.
