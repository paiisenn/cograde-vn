# 📋 Đặc Tả Kỹ Thuật & Nghiệp Vụ Module C — Student Exam Room & Zalo Parent Card (CoGrade.vn)

**Mã Module:** `MODULE-C-EXAM-ZALO-CARD`  
**Vai trò phụ trách:** `ba-agent` (Business Analyst) ➔ Bàn giao cho `coder-agent`, `tester-agent`, `security-agent`  
**Ngày lập:** 2026-10-28  

---

## 1. Mục Tiêu Nghiệp Vụ
Hoàn thiện 3 mảnh ghép trải nghiệm phía Học sinh & Phụ huynh (100% White-label, tôn vinh thương hiệu riêng của Giáo viên IELTS):
1. **Thẻ Báo Cáo Phụ Huynh Zalo (`ZaloParentCard`):** Xuất ảnh PNG tỷ lệ `4:5` sắc nét (`1080x1350` từ DOM `540x675` với `pixelRatio: 2`) để Giáo viên bấm 1 nút copy dán thẳng vào khung chat Zalo Phụ huynh mà không cần phóng to.
2. **Trang Báo Cáo Công Khai (`/report/[slug]`):** Trang xem chi tiết bài chấm cho Học sinh & Phụ huynh với bộ lọc bảo vệ PII tuyệt đối (Bảo mật Tầng 9) và chế độ đọc lỗi Inline an toàn XSS (Bảo mật Tầng 1).
3. **Phòng Làm Bài Học Sinh Chống Gian Lận (`/exam/[slug]`):** Mô phỏng giao diện thi IELTS trên máy tính (Computer-delivered IELTS) kèm chế độ chụp ảnh bài viết tay OCR, tích hợp khóa chống gian lận Client + Server-side Exam Integrity (Bảo mật Tầng 11), kiểm định Magic Bytes ảnh tải lên (Bảo mật Tầng 8) và chống spam cạn lượt chấm của giáo viên (Bảo mật Tầng 6).

---

## 2. Đặc Tả Chi Tiết 3 Thành Phần Cốt Lõi

### Phần 1: Component `ZaloParentCard` (`src/components/report-card/ZaloParentCard.tsx`) & Tích Hợp `ParentCardPreviewPanel`

#### 1.1. Kích thước & Công nghệ Xuất Ảnh
- **Kích thước DOM gốc:** Cố định chiều rộng `width: 540px`, chiều cao tối thiểu `min-height: 675px` (chuẩn tỷ lệ dọc `4:5` tối ưu cho khung chat Zalo điện thoại iOS/Android).
- **Công nghệ kết xuất:** Sử dụng `html-to-image` (`toBlob` và `toPng`) với cấu hình:
  - `pixelRatio: 2` ➔ Ảnh PNG đầu ra đạt độ phân giải chuẩn **`1080px × 1350px`**.
  - `cacheBust: true`, `backgroundColor: "#FFFFFF"`.
- **2 Nút Hành Động Chuẩn:**
  1. **`Copy Ảnh Gửi Zalo Phụ Huynh` (Primary Action - Emerald `#059669`):**
     - Gọi `toBlob(cardRef.current, { pixelRatio: 2, width: 540 })`.
     - Nếu trình duyệt hỗ trợ `navigator.clipboard?.write` và `typeof ClipboardItem !== "undefined"`, thực thi `navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])` và hiển thị trạng thái *"Đã copy ảnh vào bộ nhớ tạm! Hãy bấm Ctrl+V trong Zalo"*.
     - **Fallback thông minh:** Nếu trình duyệt (như một số WebView trên điện thoại hoặc trình duyệt cũ) không hỗ trợ copy ảnh trực tiếp vào Clipboard, tự động kích hoạt tải file PNG xuống máy và thông báo rõ cho người dùng.
  2. **`Tải Ảnh PNG (1080x1350)` (Secondary Action):**
     - Tải xuống file ảnh với tên chuẩn hóa: `Phieu-Danh-Gia-IELTS-{slugify(studentName)}.png`.

#### 1.2. Bố Cục 4 Phần Chuẩn White-Label 100%
- **Phần 1 — Header Thương Hiệu Giáo Viên:**
  - Nền màu `brandColor` của giáo viên (mặc định Deep Academic Navy `#0F172A`, kiểm tra regex hex hợp lệ `/^#[0-9A-Fa-f]{6}$/` để tránh CSS injection).
  - Bên trái: Logo tròn (`brandLogoUrl` nếu có, hoặc vòng tròn hiển thị chữ cái đầu tên lớp/giáo viên) + Tên lớp/Giáo viên (`teacherBrandName`, ví dụ: *"LỚP IELTS CÔ MAI ANH"*).
  - Bên phải: Nhãn *"PHIẾU ĐÁNH GIÁ WRITING"* kèm ngày chấm bài.
- **Phần 2 — Thông Tin Học Sinh & Huy Hiệu Điểm Số:**
  - **Họ tên Học sinh (`studentName`):** Hỗ trợ tên tiếng Việt có dấu dài từ **35 đến 80 ký tự** (ví dụ: *"Nguyễn Hoàng Phương Nhi - Lớp IELTS Intensive K14"*) với `break-words line-clamp-2 leading-snug` tự động xuống dòng mượt mà, tuyệt đối không tràn hay vỡ khung `540px`.
  - **Metadata bài viết:** Loại bài (`Task 1` / `Task 2`), Ngày nộp (`submittedDate`), Số từ viết được (`wordCount` từ).
  - **Huy hiệu `OVERALL` lớn:** Hiển thị điểm Overall Band (ví dụ `6.5`) nổi bật cùng 4 ô điểm thành phần ngang hàng: `TR / TA` | `CC` | `LR` | `GRA`.
- **Phần 3 — 3 Khối Nhận Xét Tiếng Việt Dành Riêng Cho Phụ Huynh:**
  - 📌 **Thái độ & Chuyên cần:** `parentReportCard.studentAttitudeVi`
  - 🌟 **Điểm sáng hôm nay:** `parentReportCard.keyStrengthVi`
  - 🎯 **Mục tiêu tuần tới:** `parentReportCard.nextWeekFocusVi`
- **Phần 4 — Footer Học Thuật (Cấm Từ Khóa AI):**
  - Nội dung: *"Chi tiết từng lỗi ngữ pháp & từ vựng đã được gửi qua link bài chữa riêng cho em học sinh."*
  - **Quy tắc sống còn:** Tuyệt đối không xuất hiện các từ *"AI"*, *"Bot"*, *"Tự động"*, *"CoGrade"* trên Thẻ Báo Cáo.

#### 1.3. Tích hợp vào `ParentCardPreviewPanel.tsx` (Module B)
- Cập nhật `src/components/editor/ParentCardPreviewPanel.tsx` để nhúng trực tiếp `ZaloParentCard` vào Tab 3 của Bàn Duyệt Bài 30 Giây, giúp Giáo viên vừa sửa 3 dòng nhận xét Tiếng Việt vừa nhìn thấy thẻ thật và bấm xuất ảnh PNG / Copy ảnh gửi Zalo ngay lập tức.

---

### Phần 2: Trang Báo Cáo Công Khai (`/report/[slug]` & Sanitizer `src/lib/report/public-report.ts`)

#### 2.1. Bộ Lọc Bảo Vệ Dữ Liệu Cá Nhân PII (Bảo mật Tầng 9)
- Tạo module `src/lib/report/public-report.ts` chứa hàm `sanitizePublicReportData(rawSubmission, rawTeacher, rawAssignment)`:
  - **Điều kiện hiển thị:** Chỉ cho phép truy xuất khi bài nộp có `status === "TEACHER_APPROVED"` (hoặc dữ liệu mẫu demo hợp lệ khi xem thử). Nếu bài nộp ở trạng thái `STARTED`, `SUBMITTED`, hoặc `AI_GRADED` (giáo viên chưa duyệt xong), trả về `null` (hiển thị thông báo lịch sự: *"Bài viết đang được Giáo viên chấm và duyệt kết quả"*).
  - **Loại bỏ tuyệt đối PII & Dữ liệu nhạy cảm:**
    - Không bao giờ trả về: `parent_phone`, `email` của giáo viên, `teacher_id`, `student_id`, `payment_code`, `credits_remaining`, `ai_draft_json` (bản nháp AI chưa duyệt).
  - **Lọc chú thích đã duyệt:** Chỉ giữ lại các phần tử trong `inlineAnnotations` có `acceptedByTeacher !== false` (tức `acceptedByTeacher === true`).

#### 2.2. Giao Diện Trang `/report/[slug]` (`src/app/report/[slug]/page.tsx`)
- **White-label 100%:** Toàn bộ trang mang thương hiệu Lớp của Giáo viên (`teacherBrandName`, `brandColor`). Tuyệt đối không có chữ `"AI"`, `"Bot"`, `"Tự động"`.
- **Bố cục thân thiện trên cả Điện thoại (Phụ huynh mở từ Zalo) và Máy tính (Học sinh ôn bài):**
  1. **Khối Thẻ Báo Cáo Tóm Tắt (`ZaloParentCard`):** Cho phép Phụ huynh/Học sinh xem nhanh phiếu điểm và tải ảnh PNG lưu về máy.
  2. **Khối Chi Tiết Bài Chữa Inline (Read-only Safe Highlight - Bảo mật Tầng 1):**
     - Tái sử dụng hàm `buildTextSegments(essayText, approvedAnnotations)` từ `src/lib/utils/text-segments.ts` để hiển thị bài viết học sinh kèm màu highlight (`GRAMMAR_ERROR`, `VOCAB_UPGRADE`, `COHERENCE_TIP`, `PRAISE`) hoàn toàn bằng React JSX Nodes (không dùng `dangerouslySetInnerHTML`).
     - Khi Học sinh bấm vào từng cụm từ được highlight (hoặc xem danh sách chú thích bên cạnh), hiển thị rõ: `[Từ trong bài] ➔ [Cách sửa / Nâng cấp]` và giải thích tiếng Việt của Giáo viên (không có nút Sửa/Xóa của giáo viên).
  3. **Khối Đánh Giá 4 Tiêu Chí & Bài Mẫu Nâng Band (+1.0 Rewrite) + Top 5 Từ Vựng Cần Học.**

---

### Phần 3: Phòng Thi Học Sinh Chống Gian Lận (`/exam/[slug]` & Cụm API `/api/exam/[slug]/*`)

#### 3.1. Giao Diện Phòng Làm Bài (`/exam/[slug]` - `src/app/exam/[slug]/page.tsx`)
1. **Bước 1 — Màn Hình Vào Phòng Thi (Pre-Exam Lobby):**
   - Hiển thị Tên lớp của Giáo viên, Tiêu đề đề bài, Thời gian làm bài (`time_limit_minutes` phút), Chế độ phòng thi (`strict_mode`).
   - Ô nhập **Họ và tên học sinh** (`1..80` ký tự) và nút **"Bắt Đầu Làm Bài"**.
   - Khi bấm bắt đầu ➔ Gọi `POST /api/exam/[slug]/start` để nhận `{ submissionId, submissionToken, startedAt, timeLimitMinutes, strictMode }`.
2. **Bước 2 — Màn Hình Làm Bài (Computer-Delivered IELTS Simulation):**
   - **Thanh Header Phòng Thi:**
     - Tên lớp của Giáo viên + Nhãn `Task 1` / `Task 2`.
     - **Đồng hồ đếm ngược (`Countdown Timer`):** Tính theo `startedAt` + `timeLimitMinutes`, đổi màu cảnh báo vàng khi còn dưới 5 phút và tự động thu bài khi hết giờ.
     - **Bộ đếm số từ thời gian thực (`Word count: X words`):** Kèm thanh tiến độ đạt chuẩn (`150` từ cho Task 1, `250` từ cho Task 2).
     - **Giám sát chuyển Tab (`visibilitychange`):** Lắng nghe sự kiện `document.addEventListener("visibilitychange")`, mỗi lần `document.hidden === true` trong lúc đang thi sẽ tăng biến `tabSwitchesCount` và hiển thị cảnh báo nhắc nhở học sinh tập trung làm bài.
   - **Chuyển Đổi Linh Hoạt 2 Chế Độ Nộp Bài:**
     - **Tab 1: `[Gõ bài trực tiếp]`**:
       - Khóa kỹ thuật bắt buộc trên `<textarea>` để mô phỏng phòng thi thật:
         - `spellCheck={false}`
         - `autoCorrect="off"`
         - `autoCapitalize="off"`
         - `autoComplete="off"`
         - `data-gramm="false"`
         - `data-gramm_editor="false"`
         - `data-enable-grammarly="false"`
       - **Chặn Copy-Paste khi `strict_mode = true`:** Bắt sự kiện `onPaste={(e) => { if (strictMode) { e.preventDefault(); ... } }}`, tăng bộ đếm `pasteAttemptsBlocked` thêm 1 và hiển thị thông báo nhẹ nhàng: *"Giáo viên đã bật chế độ tự viết không copy-paste"*.
     - **Tab 2: `[Chụp ảnh bài viết tay OCR]`**:
       - Cho phép học sinh chọn file ảnh chụp vở viết tay (`PNG`, `JPEG`, `WebP`, tối đa `5MB`).
       - Gửi `FormData` lên `POST /api/exam/[slug]/ocr`.
       - Sau khi `ocrAgent` trả về văn bản trích xuất nguyên trạng, đổ văn bản vào vùng kiểm tra để học sinh đọc lại, xác nhận và bấm **"Nộp Bài Chính Thức"**.
3. **Bước 3 — Nộp Bài Hoàn Tất:**
   - Gọi `POST /api/exam/[slug]/submit` kèm `submissionId`, `submissionToken`, `essayText`, `pasteAttemptsBlocked`, `tabSwitchesCount`.
   - Hiển thị màn hình xác nhận nộp bài thành công kèm thời gian hoàn thành và số từ đã viết.

#### 3.2. Bảo Mật Server-Side Exam Integrity (Tầng 11) & Anti-Wallet Draining (Tầng 6)
- Tạo module `src/lib/security/exam-integrity.ts` (bắt buộc có `import "server-only";` ở dòng 1):
  - **`createSubmissionToken(submissionId: string, assignmentSlug: string, startedAtIso: string): string`**:
    - Sử dụng HMAC-SHA256 (`crypto.createHmac("sha256", secret)`) ký trên chuỗi `${submissionId}:${assignmentSlug}:${startedAtIso}`.
  - **`verifySubmissionToken(token: string, submissionId: string, assignmentSlug: string, startedAtIso: string): boolean`**:
    - Tính lại chữ ký kỳ vọng và so sánh hằng thời gian bằng `crypto.timingSafeEqual()` để chống giả mạo `submissionId` hoặc chỉnh sửa `startedAt` từ phía Client.
  - **`calculateServerDurationSeconds(startedAtIso: string, nowMs?: number): number`**:
    - Tính chính xác thời gian làm bài thực tế trên Server: `Math.max(0, Math.floor((now - Date.parse(startedAtIso)) / 1000))`.
  - **`canAcceptNewSubmission(assignment: { is_active: boolean; submissions_count: number; max_submissions: number }): { allowed: boolean; reasonCode?: "FORBIDDEN" | "SUBMISSION_LIMIT_REACHED"; messageVi?: string }`**:
    - Kiểm tra đề bài còn mở (`is_active === true`) và tổng số bài nộp chưa vượt quá trần (`submissions_count < max_submissions`, mặc định tối đa 60 bài/đề) để chống kẻ xấu lấy link đề spam cạn sạch credit của giáo viên (Bảo mật Tầng 6).

#### 3.3. Bảo Mật Upload Ảnh OCR Bằng Magic Bytes (Tầng 8) & API OCR (`src/lib/ai/ocr.ts`)
- Tạo module `src/lib/security/magic-bytes.ts` (bắt buộc có `import "server-only";` ở dòng 1):
  - Hàm `validateImageMagicBytes(buffer: Uint8Array | Buffer, maxBytes = 5 * 1024 * 1024)`:
    - Kiểm tra kích thước `buffer.byteLength > 0 && buffer.byteLength <= maxBytes` (tối đa `5MB`).
    - Chỉ chấp nhận 3 định dạng ảnh bitmap an toàn dựa trên byte đầu tiên thực sự của file (không tin vào `file.type` hay đuôi file do Client gửi lên):
      - **PNG:** `89 50 4E 47 0D 0A 1A 0A` (8 bytes đầu)
      - **JPEG:** `FF D8 FF` (3 bytes đầu)
      - **WebP:** `52 49 46 46` (`RIFF` ở offset `0..3`) VÀ `57 45 42 50` (`WEBP` ở offset `8..11`).
    - **Từ chối tuyệt đối:** File `.svg` (bắt đầu bằng `<svg` hoặc `<?xml`), `.html`, `.exe` (`4D 5A`), file rỗng hoặc file vượt quá `5MB`.
- Tạo module `src/lib/ai/ocr.ts` (bắt buộc có `import "server-only";` ở dòng 1):
  - Hàm `transcribeHandwrittenEssay(imageBuffer: Uint8Array, mimeType: "image/png" | "image/jpeg" | "image/webp")`:
    - Sử dụng `generateText` của Vercel AI SDK với `getAiModel()` và `getOcrSystemPrompt()` (Verbatim Transcription — giữ nguyên lỗi chính tả/ngữ pháp của học sinh).
    - Nếu kết quả trả về chứa `"ERROR_UNREADABLE_IMAGE"` hoặc ngắn dưới 10 ký tự có nghĩa, trả về `{ ok: false, code: "UNREADABLE_IMAGE" }` để API báo học sinh chụp lại ảnh rõ nét hơn mà không trừ lượt chấm của giáo viên.

#### 3.4. Hợp Đồng 3 API Endpoints Phòng Thi (`src/app/api/exam/[slug]/*`)
1. **`POST /api/exam/[slug]/start` (`src/app/api/exam/[slug]/start/route.ts`):**
   - Kiểm tra `Origin` khớp `Host` (Tầng 4).
   - Rate limit: **10 requests / IP / giờ** (Tầng 6).
   - Validate body bằng `zod.strict()`: `{ studentName: z.string().trim().min(1).max(80) }` (Tầng 2).
   - Kiểm tra `canAcceptNewSubmission` (nếu vượt `max_submissions` trả mã lỗi `SUBMISSION_LIMIT_REACHED` HTTP 429/403).
   - Ghi nhận `startedAt = new Date().toISOString()` trên Server, tạo `submissionId` (UUID v4) và `submissionToken` (HMAC-SHA256).
2. **`POST /api/exam/[slug]/ocr` (`src/app/api/exam/[slug]/ocr/route.ts`):**
   - Kiểm tra `Origin` khớp `Host` (Tầng 4).
   - Rate limit: **5 requests / IP / giờ** (Tầng 6).
   - Đọc `FormData` lấy trường `file` (tuyệt đối không nhận URL ảnh từ bên ngoài để chống SSRF - Tầng 8).
   - Kiểm tra `validateImageMagicBytes(buffer)` (Tầng 8). Nếu sai định dạng hoặc > 5MB, trả về `VALIDATION_ERROR` HTTP 400.
   - Gọi `transcribeHandwrittenEssay(buffer, detectedMimeType)`. Nếu ảnh mờ không đọc được, trả về mã lỗi `UNREADABLE_IMAGE` HTTP 422 kèm thông báo tiếng Việt lịch sự.
3. **`POST /api/exam/[slug]/submit` (`src/app/api/exam/[slug]/submit/route.ts`):**
   - Kiểm tra `Origin` khớp `Host` (Tầng 4).
   - Rate limit: **5 requests / IP / giờ** (Tầng 6).
   - Validate body bằng `zod.strict()` (Tầng 2):
     - `submissionId`: UUID hợp lệ
     - `submissionToken`: chuỗi chữ ký HMAC
     - `startedAt`: chuỗi ISO timestamp
     - `studentName`: `1..80` ký tự
     - `essayText`: `20..5000` ký tự (chống bài rỗng hoặc vượt trần 5,000 ký tự)
     - `pasteAttemptsBlocked`: số nguyên `>= 0`
     - `tabSwitchesCount`: số nguyên `>= 0`
   - Xác thực `verifySubmissionToken(submissionToken, submissionId, slug, startedAt)` (Tầng 11). Nếu sai token trả `FORBIDDEN` HTTP 403.
   - Tính `serverDurationSeconds = calculateServerDurationSeconds(startedAt)` và `wordCount` trực tiếp trên Server (không tin `wordCount` do Client gửi lên).
   - Lưu bài nộp ở trạng thái `SUBMITTED` trước để bảo toàn 100% bài làm của học sinh, sau đó nếu giáo viên còn credit (`deduct_teacher_credit_atomic > -1`) và có cấu hình AI key thì tự động kích hoạt chấm nháp `AI_GRADED`.

---

## 3. Danh Sách Tiêu Chí Nghiệm Thu Đánh Số (Acceptance Criteria)

- **[AC-C1] Xuất Ảnh `ZaloParentCard` Chuẩn Tỷ Lệ 4:5 (`540x675` ➔ `1080x1350` PNG):**
  - Component `ZaloParentCard` có kích thước khung chuẩn `width: 540px`, `min-height: 675px`, gọi `html-to-image` với `pixelRatio: 2` tạo ra ảnh PNG `1080x1350`, hỗ trợ cả 2 nút **"Copy Ảnh Gửi Zalo Phụ Huynh"** (Clipboard API + fallback tải xuống) và **"Tải Ảnh PNG (1080x1350)"**.
- **[AC-C2] Xử Lý Tên Học Sinh Tiếng Việt Có Dấu Dài (35–80 Ký Tự) Không Vỡ Khung:**
  - Khi tên học sinh dài tới 80 ký tự tiếng Việt có dấu (ví dụ: *"Nguyễn Hoàng Phương Nhi - Học sinh Lớp IELTS Intensive Tối Thứ 3-5"*), `ZaloParentCard` tự động xuống dòng (`break-words line-clamp-2`) mà không làm tràn khung 540px hay đẩy lệch huy hiệu điểm `OVERALL`.
- **[AC-C3] Tuân Thủ White-Label 100% (Cấm Từ Khóa "AI", "Bot", "Tự động"):**
  - Trên toàn bộ `ZaloParentCard`, trang `/report/[slug]` và phòng thi `/exam/[slug]`, tuyệt đối không xuất hiện các từ `"AI"`, `"Bot"`, `"Tự động"`, giúp bảo vệ 100% uy tín cá nhân của Giáo viên trước Phụ huynh.
- **[AC-C4] Tích Hợp `ZaloParentCard` Trực Tiếp Vào `ParentCardPreviewPanel` Của Module B:**
  - Giáo viên đang ở Bàn Duyệt Bài 30 Giây (`TeacherStudio`) có thể xem trực tiếp `ZaloParentCard` thời gian thực và bấm xuất ảnh / copy ảnh Zalo ngay tại Tab 3.
- **[AC-C5] Bảo Vệ Dữ Liệu Cá Nhân PII Trên Trang Báo Cáo Công Khai (Bảo Mật Tầng 9):**
  - Hàm `sanitizePublicReportData` tại `src/lib/report/public-report.ts` loại bỏ triệt để `parent_phone`, `email` giáo viên, `ai_draft_json` chưa duyệt; chỉ trả về dữ liệu khi `status === "TEACHER_APPROVED"` và chỉ giữ lại các `inlineAnnotations` có `acceptedByTeacher === true`.
- **[AC-C6] Hiển Thị Bài Chữa Công Khai An Toàn XSS Tuyệt Đối (Bảo Mật Tầng 1):**
  - Trang `/report/[slug]` sử dụng `buildTextSegments` render mảng React JSX Nodes ở chế độ Read-only (học sinh bấm vào từ highlight để xem giải thích), cấm tuyệt đối `dangerouslySetInnerHTML`.
- **[AC-C7] Khóa Kỹ Thuật Chống Gian Lận Trên `<textarea>` Phòng Thi:**
  - Ô viết bài tại `/exam/[slug]` gắn đủ `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="off"`, `data-gramm="false"`, `data-gramm_editor="false"`, `data-enable-grammarly="false"`. Khi `strict_mode = true`, chặn sự kiện `onPaste`, tăng bộ đếm `pasteAttemptsBlocked` và hiện thông báo *"Giáo viên đã bật chế độ tự viết không copy-paste"*.
- **[AC-C8] Bảo Mật Thời Gian Thi Trên Server & Chống Giả Mạo Phiên Thi (Bảo Mật Tầng 11):**
  - Module `src/lib/security/exam-integrity.ts` (`import "server-only"`) ký và xác thực `submissionToken` bằng HMAC-SHA256 + `crypto.timingSafeEqual()`, tính `serverDurationSeconds` trên Server từ `startedAt` đến `submittedAt`.
- **[AC-C9] Kiểm Tra Magic Bytes Ảnh Upload OCR & Chống SSRF (Bảo Mật Tầng 8):**
  - Module `src/lib/security/magic-bytes.ts` (`import "server-only"`) kiểm tra byte đầu tiên thực sự của file buffer (chỉ nhận PNG `89 50 4E 47 0D 0A 1A 0A`, JPEG `FF D8 FF`, WebP `52 49 46 46` + `57 45 42 50`), dung lượng `<= 5MB`, chặn đứng `.svg`, `.html`, `.exe` giả mạo đuôi `.png`/`.jpg`. Không nhận URL ảnh từ bên ngoài.
- **[AC-C10] Chống Đốt Tiền API & Chống Spam Link Đề Của Giáo Viên (Bảo Mật Tầng 2, 4, 6, 10):**
  - Các API `/api/exam/[slug]/start`, `/ocr`, `/submit` đều kiểm tra `Origin` (Tầng 4), áp dụng Rate Limit theo IP (Tầng 6), kiểm tra `submissions_count < max_submissions` (Tầng 6), validate body bằng `zod.strict()` (Tầng 2), và che giấu lỗi hệ thống theo chuẩn `{ ok: false, error: { code, messageVi } }` (Tầng 10).
