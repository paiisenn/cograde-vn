# CoGrade.vn — Project Master Context (Đọc đầu phiên mới)

> **Mục đích file này:** Khi bắt đầu phiên làm việc AI mới, chỉ cần đọc file này (và tài liệu feature liên quan trong `ghi-chu/features/`) là nắm trọn 100% kiến trúc, trạng thái live, quy ước bảo mật/UI và triển khai ngay không cần quét lại toàn repo.

---

## 1. Thông tin Dự án & Hạ tầng
- **Sản phẩm:** **CoGrade.vn** — Nền tảng Quản lý Lớp IELTS, Trợ giảng AI Chấm IELTS Writing 30 giây & Xuất Thẻ Báo Cáo Phụ Huynh Zalo 4:5 (1080×1350px, 100% White-Label) dành cho Giáo viên IELTS tại Việt Nam.
- **Production Live:** https://cograde-vn.vercel.app (Vercel Project: `cograde-vn` / `prj_zSkjqFiM7JNKjd1O0L02FEeEYYjO`, Auto-Deploy từ `daohuynh05/cograde-vn` nhánh `main`)
- **GitHub Repos:**
  - `origin`: `https://github.com/paiisenn/cograde-vn` (repo chung với Tài)
  - `vercel`: `https://github.com/daohuynh05/cograde-vn` (Private mirror gắn Auto-Deploy trực tiếp vào Vercel — luôn push cả `git push origin main` và `git push vercel main`)
- **Supabase Cloud:** `https://xyqmgibfvytekexqdzkn.supabase.co` (đã chạy `supabase/migrations/001_cograde_v2_schema.sql`, bật RLS 100% trên 6 bảng)
- **Trello Board:** `CoGrade.vn — Quản Lý Dự Án V2 (2 Tuần)` (`https://trello.com/b/qiJSWSg7/...`)
- **Team:** 2 Fullstack devs — **Huỳnh** (`Huỳnh Đ.V`) & **Tài** (`Huỳnh Văn Tài`).
- **Tài khoản Test GV (Supabase Live):** `teacher.test@gmail.com` / `CoGrade12345`

---

## 2. Stack & Kiến trúc cốt lõi
- **Framework:** Next.js 15.5.x (App Router, React 19, TypeScript strict, Tailwind CSS 3.4)
- **Database & Auth:** Supabase SSR (`@supabase/ssr`, `@supabase/supabase-js`) — **2 vai trò tách biệt tuyệt đối**:
  - `teacher` (đăng nhập email thật) ➔ `/dashboard/**`
  - `student` (đăng nhập `username` quy đổi nội bộ `@student.cograde.vn`) ➔ `/student/**`, `/exam/**`
- **AI Engine (4 Agents):** Vercel AI SDK (`ai`, `@ai-sdk/google`, `@ai-sdk/openai`) trong `src/lib/ai/` (`pipeline.ts`, `prompts.ts`, `safety-and-math.ts`), chạy song song Agent Examiner (TR/CC) + Agent Linguist (LR/GRA/annotations/rewrite) + Agent Parent Card.
- **Thanh toán:** VietQR động + Webhook SePay (`POST /api/webhooks/sepay`, idempotent RPC `process_sepay_webhook`).
- **Bảng giá Launch đã chốt (khớp giữa Landing, Dashboard, Classes API & Billing):**
  - **Free (`0đ`):** Tối đa **2 lớp** (≤ 30 HS) + 15 lượt chấm AI.
  - **Gói Nạp Lẻ AI (`149.000đ`, không hết hạn — `PACK_149K`):** +60 lượt chấm AI + tối đa **5 lớp**.
  - **Giáo Viên Pro (`299.000đ/tháng` — `PRO_299K`):** +250 lượt chấm/tháng + **Không giới hạn lớp** + 100% White-Label.

---

## 3. Bản đồ Route & API hiện có
### Trang giao diện (`src/app/`)
- `/` — Landing page, chấm thử Demo 30s, bảng giá.
- `/login` — Đăng nhập 2 tab (Giáo viên / Học sinh) + Đăng ký GV.
- `/dashboard` — Tổng quan GV (3 KPI: Lượt chấm, Lớp hoạt động, Bài chờ duyệt 30s; Thống kê tiến bộ lớp; Giao đề nhanh; Cấu hình White-Label; Spotlight Coachmark Tour lần đầu).
- `/dashboard/classes` — Danh sách lớp dạng Card Grid + Modal tạo lớp mới.
- `/dashboard/classes/[id]` — Không gian Chi tiết Lớp trọn vẹn (2 tab: *Học sinh & Lịch sử bài làm* [Master-Detail trên mobile] | *Đề bài của lớp*; Modal thêm HS thủ công nhiều dòng/dán Excel & Modal giao đề ngay tại chỗ).
- `/dashboard/grade/[id]` — Bàn duyệt bài 30s thật nối DB (`PendingAiGradePanel` gọi `/api/grade` nếu bài chưa chấm; `TeacherStudio` duyệt & gọi `PATCH /api/submissions/[id]/approve`).
- `/dashboard/grade/preview` — Bản dùng thử Bàn duyệt 30s (có banner vàng DEMO).
- `/dashboard/billing` — Nạp lượt & gói VietQR (tự hiện banner DEMO khi chưa cấu hình `VIETQR_ACCOUNT_NO` / `SEPAY_WEBHOOK_SECRET`).
- `/student/dashboard` — Cổng Học sinh (bài cần làm, lịch sử điểm đã duyệt, đổi mật khẩu lần đầu).
- `/exam/[slug]` — Phòng thi Writing chống gian lận (HMAC-SHA256 token, chặn copy-paste, đếm chuyển tab, OCR bài viết tay).
- `/quiz/[slug]` — Phòng thi IELTS Reading & Listening (Split-Screen Reading / Audio Listening, chấm 0 giây chuẩn Band IDP/BC, không lộ đáp án xuống client).
- `/speak/[slug]` — Phòng thi IELTS Speaking AI (Prep Timer 60s, thu âm trực tiếp `MediaRecorder` / tải audio, Gemini 2.5 Flash chép lời & chấm 4 tiêu chí FC/LR/GRA/PR).
- `/report/[slug]` — Phiếu báo cáo Phụ huynh công khai (chỉ mở khi `TEACHER_APPROVED`, lọc sạch PII) + xuất ảnh Thẻ Zalo 1080×1350px.

### API Endpoints (`src/app/api/`)
- Auth: `/api/auth/register`, `/api/auth/signout`, `/auth/callback`
- Classes & Students: `/api/classes`, `/api/classes/[id]`, `/api/classes/[id]/students`, `/api/classes/[id]/students/[studentId]/reset-password`
- Prompt Library & OCR (V3.1): `/api/prompts` (GET/POST/DELETE), `/api/prompts/extract` (POST PDF/DOCX/TXT/Image)
- Reading & Listening (V3.2): `/api/quizzes` (GET/POST), `/api/quizzes/[slug]/submit` (POST tự chấm 0s)
- Speaking AI (V3.3): `/api/speaking` (GET/POST), `/api/speaking/[slug]/submit` (POST Audio Multimodal), `/api/speaking/submissions/[id]/approve` (PATCH duyệt 30s)
- Dashboard & Grading: `/api/dashboard` (POST tạo đề, PATCH brand + `teacher_style_note`), `/api/grade` (auto-inject `teacher_style_note`), `/api/demo/grade`, `/api/submissions/[id]/approve`
- Exam & Billing: `/api/exam/[slug]/start`, `/api/exam/[slug]/submit`, `/api/exam/[slug]/ocr`, `/api/webhooks/sepay`

---

## 4. Trạng thái Tiến độ & Roadmap
- **V2 (GĐ 0 ➔ GĐ 5):** **HOÀN THÀNH 100%** & đã Deploy Production (`https://cograde-vn.vercel.app`), tối ưu Mobile-first (Bottom Tab Bar, Master-Detail, Studio Pane Switcher).
- **V3.1 (ĐÃ HOÀN THÀNH):** Ngân hàng 24 đề, Upload/OCR PDF/DOCX/Ảnh, Teacher Style Note, Batch AI Grading (`ghi-chu/features/v3.1-prompt-bank-style-batch.md`, Migration `002_v3_1_prompts_and_style.sql`).
- **V3.2 (ĐÃ HOÀN THÀNH):** IELTS Reading & Listening tự chấm 0 giây (`ghi-chu/features/v3.2-reading-listening.md`, Migration `003_v3_2_reading_listening.sql`).
- **V3.3 (ĐÃ HOÀN THÀNH — 55/55 tests PASS):** IELTS Speaking AI thu âm + chấm 4 tiêu chí FC/LR/GRA/PR + duyệt 30s (`ghi-chu/features/v3.3-speaking-ai.md`, Migration `004_v3_3_speaking_ai.sql`).
- **V3.4 (Kế tiếp trên Trello `🚀 Roadmap V3`):** Hàng chờ gửi Zalo hàng loạt qua Zalo OA / ZNS chính chủ.

---

## 5. Quy tắc Bắt buộc (Guardrails)
1. **Bảo mật 12 tầng:** Cấm `dangerouslySetInnerHTML`/`eval` (Zero-XSS); luôn dùng `supabase.auth.getUser()` & `app_metadata.role` (cấm `getSession()` / `user_metadata.role`); `import "server-only"` cho toàn bộ module server/AI; `verifyCsrfOrigin()` trên mọi API mutating; Zod `.strict()` cho mọi payload; không commit `.env.local`.
2. **Quy chuẩn Windows local:** Dùng `"dev": "next dev"` (không dùng `--turbopack` vì lỗi `next/font/google` trên đường dẫn có dấu cách `Daily App`).
3. **Quy chuẩn Tài liệu Feature:** Mỗi feature mới từ V3.1 trở đi **bắt buộc** lưu tài liệu kỹ thuật + sơ đồ Mermaid tại `ghi-chu/features/<feature-name>.md` và cập nhật lại Mục 3 & 4 của file `PROJECT_CONTEXT.md` này.
4. **Quy trình làm việc:** Luôn chạy `npx tsc --noEmit` + `npm test` trước khi commit, hoàn thành từng module độc lập là commit & push ngay để dễ quản lý phiên bản.
