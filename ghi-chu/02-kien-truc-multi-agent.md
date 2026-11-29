# Kiến trúc Kỹ thuật & Phân công Multi-Agent (2026-10-27)

- **Tech Stack:** Next.js (App Router, TypeScript, Tailwind, shadcn/ui) + Supabase + Vercel AI SDK (`generateObject` với `zod`) + VietQR (SePay Webhook).
- **Single Source of Truth:** `src/lib/schemas/grading.ts`.
- **Pipeline AI bên trong Sản phẩm (In-App Grading):**
  - Agent 1 (OCR) -> Chạy song song Agent 2 (Examiner TR/CC) & Agent 3 (Inline Linguist LR/GRA + Rewrite) -> Agent 4 (Parent Communicator).
- **Đội ngũ 4 Subagents phát triển phần mềm (SDLC Roles: BA ➔ Coder ➔ Tester & Security):**
  1. `ba-agent` (Business Analyst): Phân tích nghiệp vụ Giáo viên/Phụ huynh, viết User Flow, Edge Cases & Acceptance Criteria.
  2. `coder-agent` (Fullstack Dev): Viết code theo đặc tả của BA, chia theo 4 vùng module (Module A: AI Engine, Module B: Teacher Studio UI, Module C: Exam Room & Zalo Card, Module D: Landing Demo, Auth & Billing).
  3. `tester-agent` (QA/Tester): Kiểm thử độc lập theo Acceptance Criteria của BA, chạy typecheck/unit test và bắt lỗi edge cases.
  4. `security-agent` (OWASP AppSec, AI & Payment Security): Rà soát 6 nhóm lỗ hổng chí mạng:
     - **Stored/DOM XSS:** Cấm tuyệt đối `dangerouslySetInnerHTML` khi highlight bài luận học sinh; cấm upload `.svg`; kiểm soát giao thức `https://` cho ảnh.
     - **SQLi & PostgREST Filter Injection:** Cấm nối chuỗi trong `.or()` của Supabase và cấm nối chuỗi SQL động trong hàm RPC.
     - **IDOR & Supabase RLS:** Dùng UUID/Nanoid khó đoán, bật RLS mọi bảng và ẩn kín `SUPABASE_SERVICE_ROLE_KEY`.
     - **AI Wallet Draining & Race Condition:** Rate limiting, giới hạn độ dài input, và trừ `credits_remaining` nguyên tử (Atomic SQL).
     - **Prompt Injection:** Cách ly bài viết học sinh bằng thẻ XML.
     - **Payment Webhook Spoofing:** Kiểm tra Secret Header và Idempotency chống cộng tiền 2 lần.
