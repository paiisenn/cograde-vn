# 04. Công Nghệ Sử Dụng, Kiến Trúc CSDL V2, Bảo Mật 12 Tầng & Hiệu Năng 7 Tầng

Tài liệu này tổng hợp đầy đủ ngăn xếp công nghệ (Tech Stack), thiết kế cơ sở dữ liệu hỗ trợ **Tài khoản Học sinh & Quota Lớp học (V2)**, hệ thống phòng thủ bảo mật 12 tầng và kiến trúc tối ưu hiệu năng 7 tầng của **CoGrade.vn**.

---

## 1. Ngăn Xếp Công Nghệ (Tech Stack Chuẩn)

### Frontend & Fullstack Framework
- **Next.js `15.1` (App Router + Turbopack):** Kết hợp linh hoạt Server Components, Server Actions (`revalidatePath`), Route Handlers và `src/instrumentation.ts` (Auto Pre-Warmer).
- **React `19.0` & TypeScript `5.7` (Strict Mode):** Khóa chặt kiểu dữ liệu từ Database ➔ API ➔ UI, đảm bảo `npx tsc --noEmit` luôn đạt 0 lỗi.
- **Tailwind CSS `3.4` + `shadcn/ui` + `lucide-react`:** Triết lý thiết kế *Academic Editorial Trust*, tối ưu tương phản WCAG AA.
- **Google Fonts (`next/font/google`):**
  - `Be Vietnam Pro` cho giao diện & Thẻ Báo Cáo Zalo tiếng Việt không vỡ dấu.
  - `Source Serif 4` cỡ `17px`, `leading-[1.95]` cho vùng đọc & gạch chân bài luận IELTS dài.

### AI Engine & Structured Outputs
- **Vercel AI SDK (`ai` v4):** Sử dụng `generateObject` kết hợp **`Zod 3.24`** để ép buộc đầu ra AI luôn tuân thủ 100% hợp đồng dữ liệu `GradingResultSchema` (`src/lib/schemas/grading.ts`).
- **Model Providers:** `@ai-sdk/google` (khuyên dùng **Gemini 2.5 Flash** cho tốc độ cao, chi phí tối ưu và đọc chữ viết tay tiếng Anh cực tốt) và hỗ trợ song song `@ai-sdk/openai`.

### Cơ Sở Dữ Liệu, Xác Thực & Lưu Trữ (Supabase PostgreSQL — Hỗ Trợ V2)
- **Supabase Cloud (PostgreSQL + Auth + Storage):**
  - `@supabase/ssr` & `@supabase/supabase-js` cho xác thực cookie an toàn phía Server (`supabase.auth.getUser()`), phân tách rõ 2 vai trò `role: 'teacher' | 'student'`.
  - **6 bảng PostgreSQL chuẩn hóa (`001_schema_rls_atomic.sql` & nâng cấp `002_student_accounts_and_class_quota.sql` dự kiến):**
    1. `teachers`: Hồ sơ giáo viên, thương hiệu White-label (`display_name`, `brand_logo_url`, `brand_color`), `credits_remaining`, `plan_tier` (`'free' | 'class_plus' | 'pro'`), `plan_expires_at`, `payment_code`.
    2. `classes`: Quản lý lớp học (`teacher_id`, `name`, `target_band`, `is_archived`). **Quota Guard V2:** Gói `free` bị chặn cứng tối đa **10 lớp** đang hoạt động; từ lớp 11+ yêu cầu `plan_tier IN ('class_plus', 'pro')` còn hạn.
    3. `students`: Hồ sơ học viên gắn với `class_id` & `teacher_id`, **mở rộng V2** với `auth_user_id` (liên kết `auth.users`), `username` / mã học sinh duy nhất, `must_change_password` để học sinh đăng nhập và lưu lịch sử dài hạn.
    4. `assignments`: Đề bài IELTS Task 1/Task 2 gắn `teacher_id` & `class_id`, `share_slug`, `time_limit_minutes`, `strict_mode`, `max_submissions`, `submissions_count`.
    5. `submissions`: Bài làm học sinh gắn chặt khóa ngoại **`student_id`** & **`class_id`** (giúp thống kê theo lớp/học sinh chính xác 100%), mốc `started_at`/`submitted_at` phía Server, thống kê chống gian lận, `ai_draft_json`, `teacher_final_json`, `overall_band`, `public_report_slug`, `status`.
    6. `payment_transactions`: Lịch sử giao dịch VietQR với ràng buộc `UNIQUE(bank_transaction_id)` chống cộng tiền 2 lần.
  - **Hàm RPC Nguyên tử (Atomic SQL):**
    - `deduct_teacher_credit_atomic`: Trừ lượt chấm nguyên tử chống Race Condition.
    - `process_sepay_webhook_atomic`: Xử lý Webhook thanh toán nguyên tử cho đủ 3 mức gói (`99K Class Plus`, `149K Lẻ AI`, `299K Pro`).
    - `create_class_with_quota_check` *(V2)*: Kiểm tra số lớp hiện tại và `plan_tier` trong cùng 1 transaction PostgreSQL để chống race condition tạo vượt 10 lớp ở gói Free.
  - **Triggers bảo mật:** Tự động tặng 15 lượt chấm khi giáo viên đăng ký (`on_auth_user_created`) và chặn tuyệt đối Client tự sửa `credits_remaining`, `plan_tier`, `plan_expires_at`.
  - **Cơ chế chịu lỗi Zero-Crash:** Tự động chuẩn hóa URL (`getSanitizedSupabaseUrl`) cắt bỏ `/rest/v1/` nếu copy nhầm và fallback an toàn khi chưa cấu hình biến môi trường.

### Xuất Ảnh Báo Cáo & Thanh Toán Việt Nam
- **`html-to-image` (Lazy Load Dynamic Import):** Xuất DOM component `ZaloParentCard` (540×675px) sang PNG độ phân giải 2x (`1080×1350px`, tỷ lệ `4:5`) để copy trực tiếp dán vào Zalo.
- **VietQR + SePay / Casso Webhook:** Tạo mã QR động theo chuẩn ngân hàng Việt Nam và tự động kích hoạt gói `99K` / `149K` / `299K` khi có biến động số dư.

---

## 2. Tiêu Chuẩn Bảo Mật 12 Tầng (Defense-in-Depth — Áp Dụng Cả V2)

Chi tiết đầy đủ nằm tại [`ghi-chu/03-tieu-chuan-bao-mat.md`](../ghi-chu/03-tieu-chuan-bao-mat.md):

| Tầng | Nội dung phòng thủ cốt lõi |
| :---: | :--- |
| **1** | **Chống XSS & HTTP Security Headers:** Cấm `dangerouslySetInnerHTML`/`eval`; highlight bài viết bằng mảng JSX `TextSegment[]`; bật CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`. |
| **2** | **Chống SQLi & Mass Assignment:** Cấm nối chuỗi động trong `.or()`/RPC; dùng tham số định kiểu và parse mọi input/JSONB bằng `zod.strict()`. |
| **3** | **Zero-Trust Auth, RLS & Chống IDOR (Mở rộng V2):** Bắt buộc `supabase.auth.getUser()` trên Server (cấm `getSession()`); bật RLS 100% bảng — Giáo viên chỉ thấy lớp/học sinh của mình (`auth.uid() = teacher_id`), Học sinh chỉ thấy bài tập của lớp mình & bài nộp của chính mình (`auth.uid() = student_auth_id`); cấm học sinh leo thang quyền sang API giáo viên. |
| **4** | **Chống CSRF & Khóa CORS:** Đối chiếu `Origin` khớp `Host` trên mọi API ghi dữ liệu; không mở CORS `*`. |
| **5** | **Chống Prompt Injection & Hậu kiểm AI:** Bọc bài viết học sinh trong `<untrusted_student_essay>`, khóa System Prompt và lọc lại `exactQuote` bằng code. |
| **6** | **Chống Đốt Tiền API, Vượt Quota Lớp & Race Condition:** Rate limit theo IP/tài khoản, giới hạn 5,000 ký tự, trừ credit bằng Atomic SQL và khóa **tối đa 10 lớp gói Free** bằng Atomic SQL Transaction ở phía Server/DB. |
| **7** | **Bảo mật Webhook VietQR:** Kiểm tra Secret bằng `crypto.timingSafeEqual`, khóa `UNIQUE(bank_transaction_id)` chống Replay Attack, xác thực `transferType === "in"` & khớp số tiền thực nhận (`99.000đ` / `149.000đ` / `299.000đ`). |
| **8** | **Bảo mật Upload Ảnh & Chống SSRF:** Kiểm tra Magic Bytes đầu file (PNG/JPEG/WebP ≤ 5MB), cấm tuyệt đối `.svg`/`.html`; không tải URL bất kỳ từ người dùng. |
| **9** | **Bảo vệ PII Học sinh & Phụ huynh:** Ẩn `parent_phone`, email giáo viên và `ai_draft_json` khỏi API công khai; cách ly tuyệt đối dữ liệu giữa các học sinh trong lớp. |
| **10** | **Bảo vệ Secrets (`server-only`) & Error Masking:** Bắt buộc `import "server-only"` ở dòng 1 mọi module Server/AI/Admin DB (kể cả API tạo tài khoản học sinh qua Admin Auth); chỉ 2 biến `NEXT_PUBLIC_` cho Supabase URL & Anon Key; không trả stack trace hay lỗi SQL thô. |
| **11** | **Chống Gian lận Thời gian thi phía Server:** Ghi `started_at` trên Server, ký `submissionToken` bằng HMAC-SHA256 gắn với `student_id` và đối chiếu thời gian thực khi nộp bài. |
| **12** | **An toàn Chuỗi cung ứng:** Kiểm tra `npm audit` định kỳ, chỉ dùng thư viện chính thống. |

---

## 3. Tiêu Chuẩn Hiệu Năng 7 Tầng (`perf-agent`)

Chi tiết đầy đủ nằm tại [`ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md`](../ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md):

1. **Tầng P1 — Cô lập thư mục `.next-dev` và `.next`:** Chặn triệt để lỗi 404 / sai MIME `text/plain` khi chạy `next build` song song lúc dev server đang mở.
2. **Tầng P2 — Turbopack & Optimize Barrel Imports:** Bật `next dev --turbopack` và `experimental.optimizePackageImports: ["lucide-react"]`.
3. **Tầng P3 — Phản hồi chuyển trang 0–10ms:** Bật Client Router Cache (`staleTimes: { dynamic: 180, static: 300 }`), trang bị `loading.tsx` nhẹ cho các route chính, `src/instrumentation.ts` tự biên dịch sẵn các route trọng tâm và `<IdleRoutePrefetcher />` nạp trước vào RAM trình duyệt.
4. **Tầng P4 — Code Splitting & Lazy Load:** Dynamic import `html-to-image` chỉ khi người dùng bấm xuất ảnh Zalo; dynamic import `@/lib/supabase/server` chỉ khi đã cấu hình DB.
5. **Tầng P5 — Chống nghẽn DNS Timeout:** Hàm `isSupabaseConfigured()` loại trừ nhanh giá trị placeholder để không treo 3–5 giây chờ mạng.
6. **Tầng P6 — Memoization:** Dùng `useMemo` cho thuật toán tách đoạn `buildTextSegments` trên bài viết dài.
7. **Tầng P7 — Kiểm soát Bundle Size:** Giữ First Load JS của mọi trang ở mức gọn nhẹ (< 150kB).

---

## 4. Quy Chuẩn Phát Triển Multi-Agent (SDLC 5 Vai Trò)

Mọi tính năng của CoGrade.vn đều tuân thủ quy trình khép kín **BA ➔ Coder ➔ Tester, Security & Performance**:
1. **`ba-agent`:** Chuyển yêu cầu thành Đặc tả nghiệp vụ, User Flow, Edge Cases & Acceptance Criteria đánh số rõ ràng.
2. **`coder-agent`:** Thực thi code theo các vùng module độc lập không xung đột, tuân thủ `zod` & TypeScript strict.
3. **`tester-agent`:** Kiểm thử độc lập từng Acceptance Criteria, chạy `npx tsc --noEmit` và bộ Unit/E2E tests (`tests/unit/*.test.ts`).
4. **`security-agent`:** Kiểm toán trọn bộ 12 tầng bảo mật (`APPROVED` / `BLOCKED`).
5. **`perf-agent`:** Kiểm toán 7 tầng hiệu năng & tốc độ chuyển trang (`OPTIMIZED`).
