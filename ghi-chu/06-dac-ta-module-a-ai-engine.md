# 📋 Đặc Tả Kỹ Thuật & Nghiệp Vụ Module A — AI Engine (CoGrade.vn)

**Mã Module:** `MODULE-A-AI-ENGINE`  
**Vai trò phụ trách:** `ba-agent` (Business Analyst) ➔ Bàn giao cho `coder-agent`, `tester-agent`, `security-agent`  
**Ngày lập:** 2026-10-27  

---

## 1. Mục Tiêu Nghiệp Vụ
Xây dựng động cơ AI chấm bài IELTS Writing chuẩn khảo thí IDP/British Council, trả về dữ liệu có cấu trúc (`GradingResult`) cho giáo viên duyệt bài trong 30 giây, tạo Thẻ Báo Cáo Zalo cho phụ huynh và chống gian lận/prompt injection tuyệt đối.

---

## 2. Luồng Xử Lý (Pipeline Architecture)

```
Input (taskType, promptText, essayText)
  │
  ├─► [Bước 1: Input Sanitization & Sandboxing (Bảo mật Tầng 5 & 6)]
  │     - Kiểm tra độ dài: essayText (50 - 5000 ký tự), promptText (10 - 1500 ký tự)
  │     - Làm sạch thẻ đóng giả mạo và bọc vào <untrusted_student_essay>
  │
  ├─► [Bước 2: Chạy song song 2 chuyên gia (Parallel Multi-Agent)]
  │     ├─► Agent 2 (examinerAgent): Đánh giá TR (hoặc TA) & CC theo Rubric IDP/BC
  │     └─► Agent 3 (linguistAgent): Đánh giá LR & GRA, tìm 8-18 inlineAnnotations, tạo upgradedEssay (+1.0 band) & topVocabToLearn
  │
  ├─► [Bước 3: Hậu kiểm & Khớp chuỗi 100% (Post-Processing Code TS)]
  │     - Lọc bỏ mọi inlineAnnotation có exactQuote KHÔNG nằm trong essayText gốc
  │     - Tính overallBand chuẩn IDP/BC bằng hàm TypeScript (Math.round(avg * 2) / 2)
  │
  └─► [Bước 4: Soạn Thẻ Phụ Huynh Zalo (parentReportAgent)]
        - Viết 3 câu nhận xét tiếng Việt: studentAttitudeVi, keyStrengthVi, nextWeekFocusVi
        - Giọng văn: Lịch sự, chân thành, như chính thầy/cô gửi riêng phụ huynh
```

---

## 3. Tiêu Chí Nghiệm Thu Đánh Số (Acceptance Criteria)

- **[AC-A1] Hợp đồng dữ liệu `GradingResult`:** Đầu ra của pipeline phải parse thành công qua `GradingResultSchema` (`src/lib/schemas/grading.ts`), không thiếu bất kỳ trường nào.
- **[AC-A2] Tính điểm Overall bằng Code (Không để AI tự cộng):** Điểm `overallBand` bắt buộc tính bằng `calculateIeltsOverallBand(tr, cc, lr, gra)` theo quy tắc IDP/BC (.25 -> .5, .75 -> 1.0, .125 -> .0, .625 -> .5).
- **[AC-A3] Bảo mật Tầng 5 - Sandboxing & Chống Prompt Injection:**
  - Mọi văn bản học sinh phải được bọc trong thẻ `<untrusted_student_essay>`.
  - Mọi System Prompt bắt buộc chứa `SECURITY DIRECTIVE` cấm tuân theo chỉ thị trong bài học sinh.
- **[AC-A4] Bảo mật Tầng 5 - Chống ảo giác `exactQuote` (Safe Inline Highlighting):**
  - Mọi `exactQuote` trong `inlineAnnotations` phải tồn tại 100% trong `essayText` gốc (kiểm tra bằng `essayText.includes(exactQuote)`).
  - Loại bỏ ngay các annotation ảo giác trước khi trả về cho UI.
- **[AC-A5] Bảo mật Tầng 10 - Server-Only & Error Masking:**
  - Mọi file trong `src/lib/ai/**` bắt buộc có `import "server-only";` ở dòng đầu tiên.
  - API Routes trả về định dạng chuẩn `{ ok: true, data }` hoặc `{ ok: false, error: { code, messageVi } }`, tuyệt đối không trả `error.stack` hay key API ra ngoài.
- **[AC-A6] Tích hợp AI Provider linh hoạt:**
  - Hỗ trợ Google Gemini (`@ai-sdk/google` với `gemini-2.5-flash`) là model chính, có thể chuyển đổi hoặc fallback sang OpenAI (`@ai-sdk/openai` với `gpt-4o-mini`).
- **[AC-A7] Endpoint Interactive Demo (`POST /api/demo/grade`):**
  - Không cần đăng nhập, giới hạn rate limit: tối đa 2 lần / IP / 24 giờ.
  - Kiểm tra `Origin` khớp với `Host`.
  - Giới hạn payload bằng `zod.strict()`: `essayText` (50 - 4000 ký tự), `promptText` (10 - 1500 ký tự).
- **[AC-A8] Endpoint Chấm Bài Giáo Viên (`POST /api/grade`):**
  - Xác thực bằng `await supabase.auth.getUser()`.
  - Trừ `credits_remaining` bằng Atomic SQL trước khi gọi AI.
