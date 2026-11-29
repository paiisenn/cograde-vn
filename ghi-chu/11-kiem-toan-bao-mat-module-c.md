# 🛡️ Báo Cáo Kiểm Toán Bảo Mật 12 Tầng — Module C: Student Exam Room & Zalo Parent Card (CoGrade.vn)

**Mã Kiểm Toán:** `SEC-AUDIT-MOD-C`  
**Vai trò thực hiện:** `security-agent` (OWASP AppSec, AI & Payment Security Auditor)  
**Ngày thực hiện:** 2026-10-28  
**Trạng thái phê duyệt:** ✅ **APPROVED (Đạt 12/12 Tầng Bảo Mật)**

---

## 1. Phạm Vi Rà Soát Mã Nguồn (12 Files Module C)
1. `src/lib/security/magic-bytes.ts`
2. `src/lib/security/exam-integrity.ts`
3. `src/lib/ai/ocr.ts`
4. `src/lib/report/public-report.ts`
5. `src/components/report-card/ZaloParentCard.tsx`
6. `src/components/report-card/ReadOnlyEssayHighlight.tsx`
7. `src/components/editor/ParentCardPreviewPanel.tsx`
8. `src/app/report/[slug]/page.tsx`
9. `src/app/exam/[slug]/page.tsx`
10. `src/app/api/exam/[slug]/start/route.ts`
11. `src/app/api/exam/[slug]/ocr/route.ts`
12. `src/app/api/exam/[slug]/submit/route.ts`

---

## 2. Kết Quả Kiểm Toán Chi Tiết Qua 12 Tầng Bảo Mật

| Tầng | Tiêu Chuẩn Bảo Mật | Kết Quả Đối Chiếu Mã Nguồn Thực Tế | Trạng Thái |
| :--- | :--- | :--- | :--- |
| **Tầng 1** | **Chống XSS Tuyệt Đối & Safe Highlighting** | - Toàn bộ 12 file tuyệt đối **KHÔNG** sử dụng `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval()`, `new Function()`.<br>- `ReadOnlyEssayHighlight.tsx` và `src/app/report/[slug]/page.tsx` sử dụng `buildTextSegments()` render mảng React JSX Nodes thuần (`<React.Fragment>` và `<button>`), tự động escape 100% payload HTML/JS độc hại.<br>- `sanitizeBrandColor()` kiểm tra regex `/^#[0-9A-Fa-f]{6}$/` (fallback `#0F172A`) chống CSS Injection; `sanitizeBrandLogoUrl()` khóa cứng `/^https:\/\/[^\s"'<>]+$/` chặn hoàn toàn URI `javascript:`/`data:`. | ✅ PASS |
| **Tầng 2** | **Chống SQLi, PostgREST Injection & Mass Assignment** | - `POST /api/exam/[slug]/start` dùng `StartExamRequestSchema` với `.strict()`.<br>- `POST /api/exam/[slug]/submit` dùng `SubmitExamRequestSchema` với `.strict()`.<br>- Các truy vấn Supabase tại `/start`, `/submit` và `/report/[slug]/page.tsx` chỉ dùng `.eq("share_slug", cleanSlug)` và `.eq("public_report_slug", cleanSlug)`, không nối chuỗi trong `.or()` hay `.filter()`. | ✅ PASS |
| **Tầng 3** | **Zero-Trust Auth & Chống IDOR** | - Không sử dụng `getSession()` ở bất kỳ file nào.<br>- Truy xuất đề thi và báo cáo công khai qua `share_slug` và `public_report_slug` ngẫu nhiên mật mã học; `submissionId` sinh trên Server bằng `crypto.randomUUID()` (UUID v4) kèm chữ ký HMAC. | ✅ PASS |
| **Tầng 4** | **Chống CSRF & Khóa CORS** | - Cả 3 API `POST /api/exam/[slug]/start`, `/ocr`, `/submit` đều kiểm tra chặt chẽ `Origin` khớp với `Host` (`new URL(origin).host !== host` trả `403 FORBIDDEN`). Không mở `Access-Control-Allow-Origin: *`. | ✅ PASS |
| **Tầng 5** | **Bảo Mật AI & Chống Prompt Injection** | - `src/lib/ai/ocr.ts` sử dụng `getOcrSystemPrompt()` (Verbatim Transcription + Security Directive) và cắt giới hạn `cleanedText.slice(0, 5000)`.<br>- Khi bài nộp tự động kích hoạt chấm nháp tại `/api/exam/[slug]/submit`, dữ liệu đi qua `gradeEssayPipeline()` bọc `<untrusted_student_essay>` và hậu kiểm lọc bỏ 100% `exactQuote` ảo giác. | ✅ PASS |
| **Tầng 6** | **Chống Đốt Tiền API (Anti-Wallet Draining), DoS & Race Condition** | - **Rate Limit theo IP:** `/start` giới hạn `10 req/IP/giờ`, `/ocr` giới hạn `5 req/IP/giờ`, `/submit` giới hạn `5 req/IP/giờ`.<br>- **Khóa số bài nộp mỗi đề:** `canAcceptNewSubmission()` kiểm tra `is_active === true` và `submissions_count < max_submissions` tại cả `/start` và `/submit` (trả `429 SUBMISSION_LIMIT_REACHED` khi đầy).<br>- **Payload Caps:** `essayText` khóa từ `20..5000` ký tự, `studentName` khóa `1..80` ký tự.<br>- **Atomic Credit Deduction:** `/submit` gọi RPC `deduct_teacher_credit_atomic` trước khi gọi `gradeEssayPipeline`. | ✅ PASS |
| **Tầng 7** | **Bảo Mật Cổng Thanh Toán VietQR** | Chưa áp dụng ở Module C (thuộc phạm vi Module D). | ⏸️ N/A |
| **Tầng 8** | **Bảo Mật File Upload (Magic Bytes) & Chống SSRF** | - `validateImageMagicBytes()` trong `src/lib/security/magic-bytes.ts` kiểm tra trực tiếp byte nhị phân đầu file: PNG (`89 50 4E 47 0D 0A 1A 0A`), JPEG (`FF D8 FF`), WebP (`52 49 46 46` ở `0..3` + `57 45 42 50` ở `8..11`), dung lượng `<= 5MB`.<br>- Chặn tuyệt đối `.svg`, `.html`, `.xml`, `.exe` giả mạo đuôi ảnh.<br>- `/api/exam/[slug]/ocr` từ chối mọi trường `imageUrl`/`url` trong `FormData`, chặn đứng SSRF. | ✅ PASS |
| **Tầng 9** | **Bảo Vệ Dữ Liệu Cá Nhân (PII Protection)** | - `sanitizePublicReportData()` trong `src/lib/report/public-report.ts` trả về `null` nếu `status !== "TEACHER_APPROVED"`.<br>- Cắt bỏ 100% các trường nhạy cảm: `parent_phone`, `email` giáo viên, `teacher_id`, `student_id`, `payment_code`, `credits_remaining`, `ai_draft_json`.<br>- Chỉ giữ lại các chú thích có `acceptedByTeacher !== false` (`acceptedByTeacher: true`). | ✅ PASS |
| **Tầng 10** | **Bảo Vệ Khóa Bí Mật (`server-only`) & Error Masking** | - Dòng 1 của toàn bộ 6 file Server (`magic-bytes.ts`, `exam-integrity.ts`, `ocr.ts`, `start/route.ts`, `ocr/route.ts`, `submit/route.ts`) đều có `import "server-only";`.<br>- Mọi khối `catch` trong 3 API routes đều trả lỗi chuẩn hóa `{ ok: false, error: { code: "INTERNAL_ERROR", messageVi } }`, không lộ `error.stack` hay lỗi DB thô. | ✅ PASS |
| **Tầng 11** | **Chống Gian Lận Phòng Thi Phía Server (Exam Integrity)** | - `src/lib/security/exam-integrity.ts` tạo chữ ký HMAC-SHA256 trên `${submissionId}:${assignmentSlug}:${startedAtIso}` và xác thực hằng thời gian bằng `crypto.timingSafeEqual()`.<br>- `calculateServerDurationSeconds()` và `countEssayWords()` tính toán độc lập trên Server khi thu bài tại `/submit`.<br>- Client `/exam/[slug]/page.tsx` khóa `<textarea>` với `spellCheck={false}`, `autoCorrect="off"`, `data-gramm="false"`, chặn `onPaste` khi `strictMode = true` và đếm `visibilitychange`. | ✅ PASS |
| **Tầng 12** | **An Toàn Chuỗi Cung Ứng** | Sử dụng thư viện chuẩn trong hệ sinh thái dự án (`crypto` tích hợp Node.js, `zod`, `html-to-image`, `ai`), biên dịch TypeScript strict `npx tsc --noEmit` đạt `Exit code 0`. | ✅ PASS |

---

## 3. Kết Luận Của Security Auditor
- **Trạng thái:** ✅ **APPROVED** (Không phát hiện lỗ hổng bảo mật nào cần chặn).
- **Bàn giao:** Module C đạt chuẩn **Defense-in-Depth 12 Tầng**, sẵn sàng chuyển sang triển khai **Module D (Landing Demo, Auth & VietQR Billing)**.
