# 04. Công Nghệ Sử Dụng, Kiến Trúc CSDL, Bảo Mật 12 Tầng & Hiệu Năng 7 Tầng

Tài liệu này tổng hợp đầy đủ ngăn xếp công nghệ (Tech Stack), kiến trúc cơ sở dữ liệu, hệ thống phòng thủ bảo mật 12 tầng và kiến trúc tối ưu hiệu năng 7 tầng của **CoGrade.vn**.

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

### Cơ Sở Dữ Liệu, Xác Thực & Lưu Trữ
- **Supabase Cloud (PostgreSQL + Auth + Storage):**
  - `@supabase/ssr` & `@supabase/supabase-js` cho xác thực cookie an toàn phía Server (`supabase.auth.getUser()`).
  - **6 bảng PostgreSQL chuẩn hóa (`supabase/migrations/001_schema_rls_atomic.sql`):**
    1. `teachers`: Hồ sơ giáo viên, thương hiệu White-label (`display_name`, `brand_logo_url`, `brand_color`), `credits_remaining`, `plan_tier`, `payment_code`.
    2. `classes`: Quản lý lớp luyện thi của giáo viên.
    3. `students`: Danh sách học viên và thông tin phụ huynh (bảo vệ PII chặt chẽ).
    4. `assignments`: Đề bài IELTS Task 1/Task 2, `share_slug`, `time_limit_minutes`, `strict_mode`, `max_submissions`, `submissions_count`.
    5. `submissions`: Bài làm học sinh, mốc `started_at`/`submitted_at` phía Server, thống kê chống gian lận, `ai_draft_json`, `teacher_final_json`, `overall_band`, `public_report_slug`, `status`.
    6. `payment_transactions`: Lịch sử giao dịch VietQR với ràng buộc `UNIQUE(bank_transaction_id)` chống cộng tiền 2 lần.
  - **2 hàm RPC Nguyên tử (Atomic SQL):**
    - `deduct_teacher_credit_atomic`: Trừ lượt chấm nguyên tử chống Race Condition.
    - `process_sepay_webhook_atomic`: Xử lý Webhook thanh toán nguyên tử (Idempotent).
  - **Triggers bảo mật:** Tự động tặng 15 lượt chấm khi đăng ký (`on_auth_user_created`) và chặn tuyệt đối Client tự sửa `credits_remaining` / `plan_tier`.
  - **Cơ chế chịu lỗi Zero-Crash:** Tự động chuẩn hóa URL (`getSanitizedSupabaseUrl`) cắt bỏ `/rest/v1/` nếu copy nhầm và fallback an toàn khi chạy offline/chưa cấu hình biến môi trường.

### Xuất Ảnh Báo Cáo & Thanh Toán Việt Nam
- **`html-to-image` (Lazy Load Dynamic Import):** Xuất DOM component `ZaloParentCard` (540×675px) sang PNG độ phân giải 2x (`1080×1350px`, tỷ lệ `4:5`) để copy trực tiếp dán vào Zalo.
- **VietQR + SePay / Casso Webhook:** Tạo mã QR động theo chuẩn ngân hàng Việt Nam và tự động cộng lượt khi có biến động số dư.

---

## 2. Tiêu Chuẩn Bảo Mật 12 Tầng (Defense-in-Depth)

Chi tiết đầy đủ nằm tại [`ghi-chu/03-tieu-chuan-bao-mat.md`](../ghi-chu/03-tieu-chuan-bao-mat.md):

| Tầng | Nội dung phòng thủ cốt lõi |
| :---: | :--- |
| **1** | **Chống XSS & HTTP Security Headers:** Cấm `dangerouslySetInnerHTML`/`eval`; highlight bài viết bằng mảng JSX `TextSegment[]`; bật CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`. |
| **2** | **Chống SQLi & Mass Assignment:** Cấm nối chuỗi động trong `.or()`/RPC; dùng tham số định kiểu và parse mọi input/JSONB bằng `zod.strict()`. |
| **3** | **Zero-Trust Auth, RLS & Chống IDOR:** Bắt buộc `supabase.auth.getUser()` trên Server (cấm `getSession()`); bật RLS 100% bảng; dùng UUID v4 & slug ngẫu nhiên khó đoán. |
| **4** | **Chống CSRF & Khóa CORS:** Đối chiếu `Origin` khớp `Host` trên mọi API ghi dữ liệu; không mở CORS `*`. |
| **5** | **Chống Prompt Injection & Hậu kiểm AI:** Bọc bài viết học sinh trong `<untrusted_student_essay>`, khóa System Prompt và lọc lại `exactQuote` bằng code. |
| **6** | **Chống Đốt Tiền API & Race Condition:** Rate limit theo IP (Demo 2/24h, Exam 5/h), khóa `max_submissions` mỗi đề, giới hạn 5,000 ký tự, trừ credit bằng Atomic SQL. |
| **7** | **Bảo mật Webhook VietQR:** Kiểm tra Secret bằng `crypto.timingSafeEqual`, khóa `UNIQUE(bank_transaction_id)` chống Replay Attack, xác thực `transferType === "in"` & số tiền thực nhận. |
| **8** | **Bảo mật Upload Ảnh & Chống SSRF:** Kiểm tra Magic Bytes đầu file (PNG/JPEG/WebP ≤ 5MB), cấm tuyệt đối `.svg`/`.html`; không tải URL bất kỳ từ người dùng. |
| **9** | **Bảo vệ PII Học sinh & Phụ huynh:** Ẩn `parent_phone`, email giáo viên và `ai_draft_json` khỏi API/trang báo cáo công khai; cách ly tuyệt đối từng `public_report_slug`. |
| **10** | **Bảo vệ Secrets (`server-only`) & Error Masking:** Bắt buộc `import "server-only"` ở dòng 1 mọi module Server/AI/Admin DB; chỉ 2 biến `NEXT_PUBLIC_` cho Supabase URL & Anon Key; không trả stack trace hay lỗi SQL thô. |
| **11** | **Chống Gian lận Thời gian thi phía Server:** Ghi `started_at` trên Server, ký `submissionToken` bằng HMAC-SHA256 và đối chiếu thời gian thực khi nộp bài. |
| **12** | **An toàn Chuỗi cung ứng:** Kiểm tra `npm audit` định kỳ, chỉ dùng thư viện chính thống. |

---

## 3. Tiêu Chuẩn Hiệu Năng 7 Tầng (`perf-agent`)

Chi tiết đầy đủ nằm tại [`ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md`](../ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md):

1. **Tầng P1 — Cô lập thư mục `.next-dev` và `.next`:** Chặn triệt để lỗi 404 / sai MIME `text/plain` khi chạy `next build` song song lúc dev server đang mở.
2. **Tầng P2 — Turbopack & Optimize Barrel Imports:** Bật `next dev --turbopack` và `experimental.optimizePackageImports: ["lucide-react"]`.
3. **Tầng P3 — Phản hồi chuyển trang 0–10ms:** Bật Client Router Cache (`staleTimes: { dynamic: 180, static: 300 }`), trang bị `loading.tsx` nhẹ cho các route chính, `src/instrumentation.ts` tự biên dịch sẵn 6 route và `<IdleRoutePrefetcher />` nạp trước vào RAM trình duyệt.
4. **Tầng P4 — Code Splitting & Lazy Load:** Dynamic import `html-to-image` chỉ khi người dùng bấm xuất ảnh Zalo; dynamic import `@/lib/supabase/server` chỉ khi đã cấu hình DB.
5. **Tầng P5 — Chống nghẽn DNS Timeout:** Hàm `isSupabaseConfigured()` loại trừ nhanh giá trị placeholder để không treo 3–5 giây chờ mạng.
6. **Tầng P6 — Memoization:** Dùng `useMemo` cho thuật toán tách đoạn `buildTextSegments` trên bài viết dài.
7. **Tầng P7 — Kiểm soát Bundle Size:** Giữ First Load JS của mọi trang ở mức gọn nhẹ (< 150kB).

---

## 4. Quy Chuẩn Phát Triển Multi-Agent (SDLC 5 Vai Trò)

Mọi tính năng của CoGrade.vn đều tuân thủ quy trình khép kín **BA ➔ Coder ➔ Tester, Security & Performance**:
1. **`ba-agent`:** Chuyển yêu cầu thành Đặc tả nghiệp vụ, User Flow, Edge Cases & Acceptance Criteria đánh số rõ ràng.
2. **`coder-agent`:** Thực thi code theo 4 vùng module độc lập (Module A, B, C, D) không xung đột, tuân thủ `zod` & TypeScript strict.
3. **`tester-agent`:** Kiểm thử độc lập từng Acceptance Criteria, chạy `npx tsc --noEmit` và bộ Unit/E2E tests (`tests/unit/*.test.ts`).
4. **`security-agent`:** Kiểm toán trọn bộ 12 tầng bảo mật (`APPROVED` / `BLOCKED`).
5. **`perf-agent`:** Kiểm toán 7 tầng hiệu năng & tốc độ chuyển trang (`OPTIMIZED`).
