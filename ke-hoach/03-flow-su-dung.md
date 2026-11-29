# 03. Flow Sử Dụng & Kiến Trúc Luồng Hệ Thống — CoGrade.vn (V2)

Tài liệu này mô tả chi tiết **6 luồng nghiệp vụ và luồng kỹ thuật trọng tâm** theo kiến trúc **V2 (Quản lý Lớp & Tài khoản Học sinh do Giáo viên tạo + Gói Lớp Plus/Pro)** của nền tảng **CoGrade.vn**.

---

## 1. Luồng Tổng Thể End-to-End V2 (Quản Lý Lớp ➔ Tài Khoản Học Sinh ➔ Chấm AI ➔ Thống Kê & Zalo)

```mermaid
flowchart TD
    A["1. Giáo viên đăng ký / đăng nhập (/login)<br/>(Free: tối đa 10 lớp + 15 lượt AI)"] --> B["2. Tạo Lớp học mới (/dashboard/classes)<br/>Kiểm tra Quota: <=10 lớp Free | 11+ cần Plus/Pro"]
    B --> C["3. Thêm Học sinh vào Lớp<br/>Hệ thống tự tạo tài khoản riêng cho từng em"]
    C --> D["4. Copy Thẻ Tài Khoản gửi Zalo cho Học sinh<br/>& Giao đề IELTS cho Lớp (/exam/share_slug)"]
    D --> E["5. Học sinh đăng nhập tài khoản của mình<br/>Xem đề trong /student/dashboard hoặc /exam/slug"]
    E --> F{"Hình thức nộp bài?"}
    F -- "Gõ máy trực tiếp" --> G["Gõ bài trên trình soạn thảo chống Paste<br/>& tắt Spellcheck/Grammarly"]
    F -- "Viết tay trên giấy" --> H["Tải ảnh chụp vở (<= 5MB)<br/>Agent 1 OCR đọc chữ nguyên văn"]
    G --> I["6. Học sinh bấm Nộp Bài Chính Thức"]
    H --> I
    I --> J["7. Server lưu SUBMITTED gắn student_id & class_id<br/>-> Trừ 1 credit nguyên tử -> Chấm nháp 4 Agents"]
    J --> K["8. Bài nộp xuất hiện trên Dashboard & Thống kê Lớp<br/>(Tự động đánh dấu Học sinh đã nộp)"]
    K --> L["9. Giáo viên mở Bàn Duyệt Bài 30 Giây<br/>Click Pop-up Giữ/Sửa/Bỏ qua & chỉnh Band"]
    L --> M["10. Bấm 'Lưu bài chấm' (TEACHER_APPROVED)<br/>Server tính lại Overall & cập nhật biểu đồ tiến bộ"]
    M --> N["11a. Copy Ảnh Thẻ Zalo (1080x1350)<br/>Gửi trực tiếp cho Phụ huynh"]
    M --> O["11b. Học sinh xem bài chữa & biểu đồ điểm<br/>ngay trong /student/dashboard hoặc /report/slug"]
```

---

## 2. Luồng Giáo Viên Tạo Lớp (Quota 10 Lớp) & Cấp Tài Khoản Học Sinh

```mermaid
sequenceDiagram
    actor GV as Giáo viên
    participant UI as /dashboard/classes
    participant API as API Classes & Students
    participant DB as Supabase Auth & PostgreSQL

    GV->>UI: 1. Bấm "Tạo Lớp Mới" (VD: IELTS Master K14)
    UI->>API: POST /api/classes { name, targetBand }
    API->>DB: Đếm số lớp đang hoạt động của teacher_id
    alt plan_tier === 'free' và count >= 10
        API-->>UI: HTTP 403 { code: "CLASS_LIMIT_REACHED" }
        UI-->>GV: Hiện hộp thoại nâng cấp Class Plus (99k/tháng) hoặc Pro (299k/tháng)
    else Hợp lệ (<= 10 lớp hoặc gói Plus/Pro)
        API->>DB: INSERT public.classes
        DB-->>UI: Tạo lớp thành công
    end

    GV->>UI: 2. Thêm danh sách Học sinh vào lớp
    UI->>API: POST /api/classes/[id]/students { students: [...] }
    loop Với từng học sinh
        API->>DB: Tạo tài khoản học sinh (username + mật khẩu tạm, role='student')
        API->>DB: INSERT public.students gắn class_id & auth_user_id
    end
    API-->>UI: Trả danh sách Thẻ Tài Khoản (username + mật khẩu tạm)
    UI-->>GV: Bấm "Copy Thẻ Tài Khoản" gửi qua Zalo cho học sinh đăng nhập
```

---

## 3. Luồng Đăng Ký & Xác Thực Giáo Viên (Bypass SMTP Rate Limit & Inline Validation)

```mermaid
sequenceDiagram
    actor GV as Giáo viên
    participant UI as Trang /login (Tab Giáo viên)
    participant API as POST /api/auth/register
    participant SB as Supabase Auth & PostgreSQL

    GV->>UI: Nhập Họ tên, Email, Mật khẩu & Nhập lại mật khẩu
    UI-->>GV: Real-time Inline Validation (bắt lỗi domain như test1@g.com, báo khớp mật khẩu, bật/tắt con mắt xem mật khẩu)
    GV->>UI: Bấm "Tạo Tài Khoản & Nhận 15 Lượt"
    UI->>API: Gửi JSON { email, password, fullName }
    API->>API: Validate zod.strict() & kiểm tra tên miền email
    API->>SB: admin.auth.admin.createUser({ email_confirm: true, user_metadata: { role: 'teacher' } })
    Note over API,SB: Bypass hoàn toàn lỗi 429 'email rate limit exceeded' của SMTP free
    SB->>SB: Trigger on_auth_user_created -> tạo dòng public.teachers (Free: <=10 lớp + 15 lượt AI)
    API-->>UI: HTTP 200 { ok: true, userId }
    UI->>SB: supabase.auth.signInWithPassword({ email, password })
    SB-->>UI: Thiết lập Session Cookie an toàn
    UI-->>GV: Tự động chuyển hướng vào /dashboard
```

*Lưu ý:* Giáo viên cũng có thể chọn **"Tiếp tục với Google OAuth"** đi qua `/auth/callback`. Học sinh đăng nhập ở **Tab Học sinh (`/login` hoặc `/student/login`)** bằng tài khoản do giáo viên cấp và được chuyển thẳng vào `/student/dashboard` (hoặc quay lại đúng link `/exam/[slug]` đang mở).

---

## 4. Luồng Học Sinh Đăng Nhập & Làm Bài Chống Gian Lận (`/exam/[slug]`)

```mermaid
sequenceDiagram
    actor HS as Học sinh
    participant PAGE as /student/dashboard & /exam/[slug]
    participant START as /api/exam/[slug]/start
    participant OCR as /api/exam/[slug]/ocr
    participant SUBMIT as /api/exam/[slug]/submit
    participant DB as Supabase PostgreSQL

    HS->>PAGE: 1. Mở /student/dashboard hoặc link /exam/[slug]
    alt Chưa đăng nhập tài khoản Học sinh
        PAGE-->>HS: Chuyển hướng tới trang Đăng nhập Học sinh (giữ redirect=/exam/[slug])
    end
    PAGE->>START: GET /api/exam/[slug]/start (kèm Session Cookie Học sinh)
    START->>DB: Xác thực auth.getUser() & kiểm tra học sinh thuộc lớp được giao đề
    DB-->>START: Trả đúng tiêu đề, đề bài, thời gian & tên lớp White-label
    START-->>PAGE: Hiển thị sảnh chờ đã gắn sẵn tên & tài khoản của học sinh

    HS->>PAGE: 2. Bấm "Bắt Đầu Làm Bài"
    PAGE->>START: POST /api/exam/[slug]/start
    START->>DB: Tạo submission (STARTED) gắn chặt student_id, class_id, started_at (Server)
    START-->>PAGE: Trả về submissionId + submissionToken (HMAC-SHA256)

    opt Nộp ảnh vở viết tay
        HS->>PAGE: Chọn ảnh chụp vở
        PAGE->>OCR: POST FormData(file) -> Kiểm tra Magic Bytes (PNG/JPEG/WebP <= 5MB)
        OCR-->>PAGE: Trả văn bản OCR nguyên văn để học sinh rà soát
    end

    HS->>PAGE: 3. Viết bài (chặn Paste, tắt Spellcheck/Grammarly) & bấm Nộp bài
    PAGE->>SUBMIT: POST { submissionId, submissionToken, startedAt, essayText, stats }
    SUBMIT->>SUBMIT: Xác thực HMAC bằng timingSafeEqual & tính thời gian thực trên Server
    SUBMIT->>DB: Lưu bài SUBMITTED gắn chặt student_id (không bao giờ mất bài)
    SUBMIT->>DB: Gọi deduct_teacher_credit_atomic -> Chạy AI chấm nháp -> AI_GRADED
    SUBMIT-->>PAGE: Thông báo nộp bài thành công & lưu vào lịch sử tài khoản Học sinh
```

---

## 5. Luồng Chấm Bài Multi-Agent AI Pipeline (Module A)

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

## 6. Luồng Thanh Toán VietQR 3 Gói & Webhook Tự Động (SePay / Casso)

```mermaid
sequenceDiagram
    actor GV as Giáo viên
    participant BILL as /dashboard/billing
    participant BANK as App Ngân hàng VN
    participant SEPAY as SePay / Casso
    participant HOOK as POST /api/webhooks/sepay
    participant DB as Supabase PostgreSQL

    GV->>BILL: Chọn gói:<br/>• Class Plus: 99.000đ/tháng (Mở >10 lớp)<br/>• Nạp lẻ AI: 149.000đ (60 lượt không hết hạn)<br/>• Pro All-in-One: 299.000đ/tháng (>10 lớp + 250 AI + White-label)
    BILL-->>GV: Tạo mã VietQR động kèm nội dung CK định danh "CGxxxxxxxx"
    GV->>BANK: Quét QR và chuyển khoản
    BANK->>SEPAY: Báo biến động số dư
    SEPAY->>HOOK: POST Webhook kèm Header Authorization: Apikey <secret>
    HOOK->>HOOK: So sánh Secret bằng crypto.timingSafeEqual (chống Timing Attack)
    HOOK->>HOOK: Validate payload bằng zod.strict(), kiểm tra transferType === "in"
    HOOK->>HOOK: Regex tách mã CG[A-F0-9]{8} & phân loại mức tiền (99K / 149K / 299K)
    HOOK->>DB: Gọi RPC process_sepay_webhook_atomic(txId, code, amount, raw)
    Note over DB: Khóa UNIQUE(bank_transaction_id) chống Replay Attack / cộng tiền 2 lần
    DB-->>HOOK: Cập nhật plan_tier / plan_expires_at (mở >10 lớp) & cộng credits_remaining nguyên tử
    HOOK-->>SEPAY: Luôn trả HTTP 200 { ok: true }
```
