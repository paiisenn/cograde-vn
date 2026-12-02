# Nhật Ký Tiến Độ Thực Tế — CoGrade.vn (V2)

> **Cập nhật:** 2026-12-02 · **Team Fullstack:** Huỳnh & Tài · **Nhánh chính:** `main`

## Đã Hoàn Thành 100% (GĐ 0 ➔ GĐ 5 — Xây Thẳng Chuẩn V2)
- [x] **[GĐ0][Huỳnh] Nền tảng Next.js 15, Design System & Role-Aware Header:** Khởi tạo Next.js 15 (App Router, Turbopack), TypeScript strict, Tailwind CSS 3.4, hệ `:root` tokens chuẩn 5 skill UI (`Be Vietnam Pro` + `Source Serif 4`), Security Headers Tầng 1 (`next.config.ts`), `SiteHeader.tsx` phân quyền 4 vai trò.
- [x] **[GĐ0][Tài] Migration SQL V2 & Supabase Helpers:** `supabase/migrations/001_cograde_v2_schema.sql` (6 bảng V2, 100% RLS 2 vai trò `teacher`/`student`, Trigger bảo mật, 3 RPC nguyên tử), `src/lib/supabase/*` chuẩn `server-only` & `getSanitizedSupabaseUrl`.
- [x] **[GĐ1][Huỳnh] Hệ thống Auth 2 vai trò:** `/login` (2 tab Giáo viên / Học sinh, Real-time Inline Validation, Confirm Password, Eye toggle), `/api/auth/register` (bypass SMTP 429), `/auth/callback` (Google OAuth), `/api/auth/signout`, `src/middleware.ts` Zero-Trust `getUser()`.
- [x] **[GĐ1][Tài] Quản lý Lớp & Tạo Nhanh Tài Khoản HS từ Excel:** `/dashboard/classes`, `/api/classes/**`, copy-paste Excel tự sinh tài khoản hàng loạt, Copy Thẻ Tài Khoản gửi Zalo & Reset mật khẩu 1 chạm.
- [x] **[GĐ2][Tài] Module A — AI Engine 4 Agents:** Pipeline `ocrAgent`, `examinerAgent`, `linguistAgent` (song song `Promise.all`), `parentReportAgent`, Hard Band Caps IDP/BC, chống Prompt Injection (`<untrusted_student_essay>`), lọc `exactQuote` 100%, `/api/grade` & `/api/demo/grade`.
- [x] **[GĐ2][Huỳnh] Module B — Bàn Duyệt Bài 30 Giây:** `TeacherStudio` Split-Screen 60/40, `InlineEssayReader` Zero-XSS JSX (`buildTextSegments` + `useMemo`), `AnnotationPopover` (Giữ/Sửa/Bỏ qua, `z-40`), 3 Tabs & tính lại `Overall Band` thời gian thực.
- [x] **[GĐ3][Tài] Module C (Exam) — Phòng Thi Chống Gian Lận, OCR & Cổng Học Sinh:** `/student/dashboard`, `/exam/[slug]`, `/api/exam/[slug]/{start,ocr,submit}` với Magic Bytes PNG/JPEG/WebP ≤ 5MB và HMAC-SHA256 gắn `student_id`.
- [x] **[GĐ3][Huỳnh] Module C (Report) — Thẻ Báo Cáo Zalo `1080×1350`, API Duyệt Bài & `/report/[slug]`:** `ZaloParentCard` lazy-load `html-to-image` (Copy Clipboard + Tải PNG), `PATCH /api/submissions/[id]/approve`, bộ lọc PII Tầng 9 (`sanitizePublicReportData`).
- [x] **[GĐ4][Huỳnh] Module D (Growth) — Interactive Demo & Dashboard Thống Kê Lớp:** Trang chủ `/` tích hợp `InteractiveLandingDemo` (bảng giá mới: Free 2 lớp + 15 lượt / Nạp Lẻ 149k + 5 lớp / Pro 299k Không giới hạn + 100% White-Label) và `/dashboard` thống kê tiến bộ theo Lớp & từng Học sinh.
- [x] **[GĐ4][Tài] Module D (Billing) — Thanh Toán VietQR & SePay Webhook:** `/dashboard/billing`, `POST /api/webhooks/sepay` (`crypto.timingSafeEqual`, Idempotency chống Replay Attack).
- [x] **[GĐ5][Tài & Huỳnh] Bảo Mật 12 Tầng, Hiệu Năng 7 Tầng & Kiểm Thử E2E:** `src/instrumentation.ts` (Pre-Warmer), `IdleRoutePrefetcher.tsx`, 5 file `loading.tsx`, bộ Unit & E2E Tests (47/47 PASS), `tsc --noEmit` 0 lỗi, `npm run build` PASS.

## Tiếp Theo (Deploy Production & Roadmap V3)
- [ ] Deploy lên **Vercel Production** & cấu hình Environment Variables (Supabase URL/Keys, `GOOGLE_GENERATIVE_AI_API_KEY`, `EXAM_INTEGRITY_SECRET`, `SEPAY_WEBHOOK_SECRET`, VietQR).
- [ ] Thử nghiệm thực tế với 5 giáo viên IELTS trên lớp thật (Calibration AI + Feedback UX).
- [ ] **Roadmap V3 (trên Trello):** IELTS Speaking AI ➔ IELTS Reading & Listening ➔ Kho Đề Cambridge 1 chạm ➔ Zalo OA/ZNS gửi hàng loạt tự động & Gói Trung Tâm 699k.
