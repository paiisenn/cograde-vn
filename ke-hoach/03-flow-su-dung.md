# 03. Flow Sử Dụng & Kiến Trúc Luồng Hệ Thống — CoGrade.vn

Tài liệu này mô tả chi tiết **5 luồng nghiệp vụ và luồng kỹ thuật trọng tâm** của nền tảng **CoGrade.vn**, giúp đội ngũ phát triển, kiểm thử và vận hành nắm rõ hành trình từng vai trò từ đầu đến cuối.

---

## 1. Luồng Tổng Thể End-to-End (Giáo viên ➔ Học sinh ➔ AI ➔ Phụ huynh)

```mermaid
flowchart TD
    A["1. Giáo viên truy cập CoGrade.vn<br/>Bấm 'Dành cho Giáo viên' / Đăng nhập"] --> B["2. Thiết lập Thương hiệu Lớp<br/>(Tên lớp, Màu thương hiệu White-label)"]
    B --> C["3. Tạo Đề bài IELTS Task 1 / Task 2<br/>Hệ thống sinh link /exam/share_slug"]
    C --> D["4. Giáo viên gửi link /exam/slug<br/>vào nhóm Zalo lớp học"]
    D --> E["5. Học sinh bấm link (không cần tài khoản)<br/>Nhập họ tên -> Bắt đầu làm bài"]
    E --> F{"Hình thức nộp bài?"}
    F -- "Gõ máy trực tiếp" --> G["Gõ bài trên trình soạn thảo chống Paste<br/>& tắt Spellcheck/Grammarly"]
    F -- "Viết tay trên giấy" --> H["Tải ảnh chụp vở (<= 5MB)<br/>Agent 1 OCR đọc chữ nguyên văn"]
    G --> I["6. Học sinh bấm Nộp Bài Chính Thức"]
    H --> I
    I --> J["7. Server lưu bài SUBMITTED trước<br/>-> Trừ 1 credit nguyên tử -> Chấm nháp 4 Agents"]
    J --> K["8. Bài nộp xuất hiện ngay đầu /dashboard<br/>của Giáo viên"]
    K --> L["9. Giáo viên mở Bàn Duyệt Bài 30 Giây<br/>Click Pop-up Giữ/Sửa/Bỏ qua & chỉnh Band"]
    L --> M["10. Bấm 'Lưu bài chấm' (TEACHER_APPROVED)<br/>Server tính lại Overall & mở khóa /report/slug"]
    M --> N["11a. Copy Ảnh Thẻ Zalo (1080x1350)<br/>Gửi trực tiếp cho Phụ huynh"]
    M --> O["11b. Copy link /report/slug<br/>Gửi cho Học sinh xem bài chữa & bài nâng Band"]
```

---

## 2. Luồng Đăng Ký & Xác Thực Giáo Viên (Bypass SMTP Rate Limit & Inline Validation)

```mermaid
sequenceDiagram
    actor GV as Giáo viên
    participant UI as Trang /login (Client)
    participant API as POST /api/auth/register
    participant SB as Supabase Auth & PostgreSQL

    GV->>UI: Nhập Họ tên, Email, Mật khẩu & Nhập lại mật khẩu
    UI-->>GV: Real-time Inline Validation (bắt lỗi domain như test1@g.com, báo khớp mật khẩu, bật/tắt con mắt xem mật khẩu)
    GV->>UI: Bấm "Tạo Tài Khoản & Nhận 15 Lượt"
    UI->>API: Gửi JSON { email, password, fullName }
    API->>API: Validate zod.strict() & kiểm tra tên miền email
    API->>SB: admin.auth.admin.createUser({ email_confirm: true })
    Note over API,SB: Bypass hoàn toàn lỗi 429 'email rate limit exceeded' của SMTP free
    SB->>SB: Trigger on_auth_user_created -> tạo dòng public.teachers (15 lượt miễn phí)
    API-->>UI: HTTP 200 { ok: true, userId }
    UI->>SB: supabase.auth.signInWithPassword({ email, password })
    SB-->>UI: Thiết lập Session Cookie an toàn
    UI-->>GV: Tự động chuyển hướng vào /dashboard
```

*Lưu ý bổ sung:* Giáo viên cũng có thể chọn **"Tiếp tục với Google OAuth"** đi qua `/auth/callback` để trao đổi mã OAuth lấy phiên làm việc, hoặc dùng chế độ **Hybrid Test Nhanh** tự khởi tạo giáo viên mặc định trên PostgreSQL thật khi kiểm thử.

---

## 3. Luồng Phòng Thi Học Sinh Chống Gian Lận (`/exam/[slug]`)

```mermaid
sequenceDiagram
    actor HS as Học sinh
    participant PAGE as StudentExamRoomPage
    participant START as /api/exam/[slug]/start
    participant OCR as /api/exam/[slug]/ocr
    participant SUBMIT as /api/exam/[slug]/submit
    participant DB as Supabase PostgreSQL

    HS->>PAGE: 1. Mở link /exam/[slug]
    PAGE->>START: GET /api/exam/[slug]/start (cache: no-store)
    START->>DB: Truy vấn bảng assignments theo share_slug
    DB-->>START: Trả về đúng tiêu đề, đề bài, thời gian & tên lớp
    START-->>PAGE: Hiển thị sảnh chờ đúng 100% tên đề Giáo viên tạo

    HS->>PAGE: 2. Nhập họ tên & bấm "Bắt Đầu Làm Bài"
    PAGE->>START: POST /api/exam/[slug]/start { studentName }
    START->>DB: Kiểm tra is_active & submissions_count < max_submissions
    START->>DB: Tạo submission trạng thái STARTED (started_at = Server time)
    START-->>PAGE: Trả về submissionId + submissionToken (HMAC-SHA256)

    opt Nộp ảnh vở viết tay
        HS->>PAGE: Chọn ảnh chụp vở
        PAGE->>OCR: POST FormData(file)
        OCR->>OCR: Kiểm tra Magic Bytes (PNG/JPEG/WebP <= 5MB)
        OCR-->>PAGE: Trả về văn bản OCR nguyên văn để học sinh kiểm tra
    end

    HS->>PAGE: 3. Viết bài (chặn Paste, tắt Spellcheck/Grammarly) & bấm Nộp bài
    PAGE->>SUBMIT: POST { submissionId, submissionToken, startedAt, essayText, stats }
    SUBMIT->>SUBMIT: Xác thực HMAC bằng timingSafeEqual & tính thời gian thực trên Server
    SUBMIT->>DB: Lưu bài nộp trạng thái SUBMITTED (chống mất bài)
    SUBMIT->>DB: Gọi deduct_teacher_credit_atomic -> Chạy AI chấm nháp -> AI_GRADED
    SUBMIT-->>PAGE: Trả về thống kê đã nộp bài thành công
```

---

## 4. Luồng Chấm Bài Multi-Agent AI Pipeline (Module A)

```mermaid
flowchart LR
    IN["Đầu vào bài luận<br/>(Text hoặc Ảnh OCR)"] --> CAP["Kiểm tra độ dài<br/>(<= 5,000 ký tự)"]
    CAP --> WRAP["Khử thẻ giả & bọc trong<br/>untrusted_student_essay (Tầng 5)"]
    WRAP --> A2["Agent 2: examinerAgent<br/>Chấm TA/TR + CC<br/>(Phân nhánh Task 1 vs Task 2)"]
    WRAP --> A3["Agent 3: linguistAgent<br/>Chấm LR + GRA + 8-18 Inline Annotations<br/>+ Bài nâng +1.0 Band + Top 5 Vocab"]
    A2 --> VERIFY["Hậu kiểm bằng Code TypeScript:<br/>1. Tính Overall chuẩn IDP/BC<br/>2. Lọc exactQuote tồn tại 100% trong bài gốc"]
    A3 --> VERIFY
    VERIFY --> A4["Agent 4: parentReportAgent<br/>Soạn 3 nhận xét Tiếng Việt tự nhiên<br/>dành riêng cho Phụ huynh Zalo"]
    A4 --> OUT["GradingResult JSON<br/>(Đạt chuẩn Zod Schema)"]
```

---

## 5. Luồng Thanh Toán VietQR & Webhook Tự Động (SePay / Casso)

```mermaid
sequenceDiagram
    actor GV as Giáo viên
    participant BILL as /dashboard/billing
    participant BANK as App Ngân hàng VN
    participant SEPAY as SePay / Casso
    participant HOOK as POST /api/webhooks/sepay
    participant DB as Supabase PostgreSQL

    GV->>BILL: Chọn gói 149.000đ (60 lượt) hoặc 299.000đ (Pro 250 lượt)
    BILL-->>GV: Tạo mã VietQR động kèm nội dung CK định danh "CGxxxxxxxx"
    GV->>BANK: Quét QR và chuyển khoản
    BANK->>SEPAY: Báo biến động số dư
    SEPAY->>HOOK: POST Webhook kèm Header Authorization: Apikey <secret>
    HOOK->>HOOK: So sánh Secret bằng crypto.timingSafeEqual (chống Timing Attack)
    HOOK->>HOOK: Validate payload bằng zod.strict(), kiểm tra transferType === "in"
    HOOK->>HOOK: Regex tách mã CG[A-F0-9]{8} từ nội dung chuyển khoản
    HOOK->>DB: Gọi RPC process_sepay_webhook_atomic(txId, code, amount, raw)
    Note over DB: Khóa UNIQUE(bank_transaction_id) chống Replay Attack / cộng tiền 2 lần
    DB-->>HOOK: Cộng credits_remaining & nâng cấp plan_tier nguyên tử
    HOOK-->>SEPAY: Luôn trả HTTP 200 { ok: true }
```
