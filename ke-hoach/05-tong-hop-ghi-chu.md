# 05. Tổng Hợp Toàn Bộ Hệ Thống Tài Liệu `ghi-chu/` & `docs/`

Dự án **CoGrade.vn** duy trì hệ thống bộ nhớ dự án chuẩn mực gồm **19 file trong `ghi-chu/`** (kèm `muc-luc.md`) và **4 tài liệu thiết kế cốt lõi trong `docs/`**. Bảng dưới đây tổng hợp đầy đủ vai trò và nội dung từng file để tra cứu nhanh.

---

## 1. Danh Mục 19 File Trong Thư Mục `ghi-chu/`

| # | Tên file | Giai đoạn | Tóm tắt nội dung cốt lõi |
| :-: | :--- | :--- | :--- |
| 00 | [`muc-luc.md`](../ghi-chu/muc-luc.md) | Mục lục | Bảng chỉ mục 1 dòng/file cho toàn bộ hệ thống bộ nhớ `ghi-chu/`. |
| 01 | [`01-quyet-dinh-san-pham.md`](../ghi-chu/01-quyet-dinh-san-pham.md) | Định hướng (V2) | Chốt ngách Giáo viên IELTS VN, Quản lý lớp & tài khoản học sinh do giáo viên cấp, White-label 100%, Thẻ Zalo và 3 gói Free (<=10 lớp) / Class Plus 99k (+ Lẻ AI 149k) / Pro 299k. |
| 02 | [`02-kien-truc-multi-agent.md`](../ghi-chu/02-kien-truc-multi-agent.md) | Kiến trúc | Quy hoạch 4 AI Agents chấm bài bên trong app + đội ngũ SDLC Subagents (`ba`, `coder`, `tester`, `security`) và 4 vùng module code. |
| 03 | [`03-tieu-chuan-bao-mat.md`](../ghi-chu/03-tieu-chuan-bao-mat.md) | Bảo mật | **Tiêu chuẩn Bảo mật 12 Tầng (Defense-in-Depth):** XSS/CSP, SQLi/Zod, Zero-Trust RLS/IDOR, CSRF, Prompt Injection, Anti-Wallet Draining, VietQR Webhook, Magic Bytes/SSRF, PII, `server-only`, Exam Integrity & Supply Chain. |
| 04 | [`04-tai-lieu-thuc-thi.md`](../ghi-chu/04-tai-lieu-thuc-thi.md) | Hợp đồng | Tổng kết 4 mảnh ghép kỹ thuật khóa hợp đồng trước khi viết code (SQL/RLS/RPC, UI/UX Zalo Card, AI Prompts/Rubric, API & `.env`). |
| 05 | [`05-khoi-tao-bo-khung-code.md`](../ghi-chu/05-khoi-tao-bo-khung-code.md) | Khởi tạo | Thiết lập khung Next.js 15, Tailwind, shadcn/ui, font `Be Vietnam Pro` + `Source Serif 4`, cấu hình Security Headers trong `next.config.ts`. |
| 06 | [`06-dac-ta-module-a-ai-engine.md`](../ghi-chu/06-dac-ta-module-a-ai-engine.md) | Module A | Đặc tả BA & Acceptance Criteria cho AI Engine: Pipeline 4 Agents, hàm tính Overall chuẩn IDP/BC, hậu kiểm `exactQuote`, bảo vệ Prompt Injection. |
| 07 | [`07-kiem-toan-bao-mat-module-a.md`](../ghi-chu/07-kiem-toan-bao-mat-module-a.md) | Module A | Báo cáo Kiểm toán Bảo mật 12 Tầng Module A: **APPROVED (12/12)**, Unit Test 5/5 PASS. |
| 08 | [`08-dac-ta-module-b-teacher-studio.md`](../ghi-chu/08-dac-ta-module-b-teacher-studio.md) | Module B | Đặc tả BA & AC cho Bàn Duyệt Bài 30 Giây: Split-Screen, Highlight 4 màu bằng JSX an toàn, Pop-up duyệt 1 chạm, tự tính lại Band. |
| 09 | [`09-kiem-toan-bao-mat-module-b.md`](../ghi-chu/09-kiem-toan-bao-mat-module-b.md) | Module B | Báo cáo Kiểm toán Bảo mật 12 Tầng Module B: **APPROVED (12/12)**, chống XSS 100%, Unit Test 5/5 PASS. |
| 10 | [`10-dac-ta-module-c-exam-zalo-card.md`](../ghi-chu/10-dac-ta-module-c-exam-zalo-card.md) | Module C | Đặc tả BA (`[AC-C1]`–`[AC-C10]`): Phòng thi chống gian lận, OCR Magic Bytes, Thẻ Báo Cáo Zalo `1080×1350px` & bộ lọc PII trang `/report/[slug]`. |
| 11 | [`11-kiem-toan-bao-mat-module-c.md`](../ghi-chu/11-kiem-toan-bao-mat-module-c.md) | Module C | Báo cáo Kiểm toán Bảo mật 12 Tầng Module C: **APPROVED (12/12)** — Magic Bytes, HMAC Exam Integrity, Anti-Wallet Draining & PII Sanitizer. |
| 12 | [`12-dac-ta-module-d-demo-billing.md`](../ghi-chu/12-dac-ta-module-d-demo-billing.md) | Module D | Đặc tả BA (`[AC-D1]`–`[AC-D9]`): Landing Interactive Demo, Teacher Dashboard, API Phê duyệt bài chấm & Thanh toán SePay VietQR. |
| 13 | [`13-kiem-toan-bao-mat-module-d.md`](../ghi-chu/13-kiem-toan-bao-mat-module-d.md) | Module D | Báo cáo Kiểm toán Bảo mật 12 Tầng Module D: **APPROVED (12/12)** — Timing-Safe Webhook, Idempotency Replay Guard, Server-side Band Recalc. |
| 14 | [`14-tieu-chuan-hieu-nang-perf-agent.md`](../ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md) | Hiệu năng | **Tiêu chuẩn Hiệu năng 7 Tầng (`perf-agent`):** Tách `.next-dev`/`.next`, Turbopack, `staleTimes`, `instrumentation.ts` Pre-Warmer, `IdleRoutePrefetcher` 0–10ms. |
| 15 | [`15-dong-bo-header-dieu-huong-logo.md`](../ghi-chu/15-dong-bo-header-dieu-huong-logo.md) | UI/UX | Quy chuẩn Header đồng nhất toàn hệ thống và gắn `<Link href="/">` cho Logo `CoGrade.vn` trên mọi phân hệ. |
| 16 | [`16-lien-thong-du-lieu-e2e-va-nut-luu.md`](../ghi-chu/16-lien-thong-du-lieu-e2e-va-nut-luu.md) | E2E & QA | Liên thông dữ liệu bền vững từ lúc học sinh nộp bài ➔ Dashboard ➔ Bấm *"Lưu bài chấm"* ➔ Mở khóa `/report/[slug]` & kiểm thử 100% nút bấm. |
| 17 | [`17-dac-ta-supabase-db-auth-that.md`](../ghi-chu/17-dac-ta-supabase-db-auth-that.md) | Real DB | Chuyển đổi lưu trữ 100% trên Supabase Cloud PostgreSQL thật, xác thực Email/Google OAuth, Hybrid Demo Teacher & chuẩn hóa URL chống lỗi `CANNOT_INIT_DB_TEACHER`. |
| 18 | [`18-nang-cap-auth-header-phan-quyen-va-exam-slug.md`](../ghi-chu/18-nang-cap-auth-header-phan-quyen-va-exam-slug.md) | Nâng cấp | API `/api/auth/register` bypass SMTP 429, Inline Validation Email (`test1@g.com`), Confirm Password, nút ẩn/xem mật khẩu, chống Pop-up che Header, Role-Aware Header & truy vấn đúng đề thi theo `share_slug`. |
| 19 | [`19-quyet-dinh-tai-khoan-hoc-sinh-va-goi-lop-plus-pro.md`](../ghi-chu/19-quyet-dinh-tai-khoan-hoc-sinh-va-goi-lop-plus-pro.md) | **Quyết định V2** | Chuyển phòng thi sang mô hình **Giáo viên tạo Lớp & cấp Tài khoản đăng nhập riêng cho từng Học sinh** để thống kê tiến bộ chính xác; chốt mô hình 3 gói **Free (<=10 lớp + 15 AI)** / **Class Plus 99k/tháng (>10 lớp) + Lẻ AI 149k/60 bài** / **Pro 299k/tháng (All-in-One)**. |

---

## 2. Danh Mục 4 Tài Liệu Thực Thi Trong Thư Mục `docs/`

| File | Mục đích & Phạm vi |
| :--- | :--- |
| [`docs/MASTER_BLUEPRINT.md`](../docs/MASTER_BLUEPRINT.md) | Bản thiết kế tổng thể (Master Blueprint) định hình kiến trúc & phạm vi dự án CoGrade.vn. |
| [`docs/UI_UX_DESIGN_SYSTEM.md`](../docs/UI_UX_DESIGN_SYSTEM.md) | Định nghĩa triết lý *Academic Editorial Trust*, bảng màu WCAG AA, Typography tiếng Việt/Anh, bố cục Split-Screen và thông số ảnh Thẻ Zalo `1080×1350px`. |
| [`docs/AI_PROMPTS_AND_IELTS_RUBRIC.md`](../docs/AI_PROMPTS_AND_IELTS_RUBRIC.md) | Khóa công thức làm tròn IELTS Overall bằng TypeScript, kỹ thuật chống Prompt Injection và đặc tả chi tiết 4 AI Agents. |
| [`docs/API_AND_ENV_SPEC.md`](../docs/API_AND_ENV_SPEC.md) | Hợp đồng toàn bộ REST API Routes, định dạng lỗi che giấu hệ thống (Error Masking), hạn mức Rate Limit và quy tắc biến môi trường `.env`. |

---

## 3. Nhật Ký Tiến Độ & Lộ Trình V2 (`dang-lam.md`)
- File [`dang-lam.md`](../dang-lam.md) lưu danh sách toàn bộ hạng mục MVP đã hoàn thành và các đầu việc tiếp theo của giai đoạn **V2** (Migration `002` cho Tài khoản Học sinh & Quota 10 lớp, UI Quản lý Lớp/Học sinh/Thống kê, và Cổng đăng nhập Học sinh).
