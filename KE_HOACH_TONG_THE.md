# 📋 BẢN KẾ HOẠCH TỔNG THỂ DỰ ÁN COGRADE.VN

> **Tên dự án:** CoGrade.vn — Nền tảng Trợ giảng Chấm IELTS Writing 30 Giây & Xuất Thẻ Báo Cáo Phụ Huynh Zalo (White-Label)  
> **Thị trường:** Việt Nam (Giáo viên dạy IELTS tự do & Lớp luyện thi IELTS quy mô nhỏ/vừa)  
> **Trạng thái hiện tại:** Đã hoàn thiện kiến trúc MVP trọn bộ 4 Module (A, B, C, D), tích hợp CSDL thật Supabase PostgreSQL & Auth, vượt qua Kiểm toán Bảo mật 12 Tầng và Tối ưu Hiệu năng 7 Tầng.

---

## PHẦN 1: ĐỐI TƯỢNG SỬ DỤNG (TARGET USERS & PERSONAS)

CoGrade.vn phục vụ **3 nhóm người dùng tương tác trong một vòng tròn khép kín**, trong đó **Giáo viên** là khách hàng trả phí trung tâm, còn **Học sinh** và **Phụ huynh** là người thụ hưởng giúp tăng uy tín và tỷ lệ giữ chân học viên cho lớp học.

### 1.1. Giáo viên IELTS độc lập & Chủ lớp luyện thi nhỏ (Khách hàng chính — Prosumer)
- **Chân dung:** Giáo viên IELTS Band 7.5–8.5 dạy online/offline (quy mô 15–120 học viên), trực tiếp đứng lớp và chấm bài mỗi tối.
- **Nỗi đau (Pain Points):**
  - Chấm kỹ một bài Writing Task 2 kèm chỉ lỗi ngữ pháp, gợi ý từ vựng Band 7.0+ và viết lại bài mẫu mất **20–30 phút/bài**; cuối tuần tồn đọng hàng chục bài.
  - Phụ huynh Việt Nam thường xuyên nhắn Zalo hỏi tình hình học tập của con, nhưng giáo viên không kịp viết báo cáo riêng cho từng em.
  - Học sinh làm bài ở nhà thường lén bật Grammarly hoặc copy từ ChatGPT khiến điểm thực tế không phản ánh đúng năng lực.
  - Các công cụ chấm AI phổ thông gắn đầy nhãn "AI" khiến phụ huynh/học sinh cảm giác thầy/cô "giao khoán cho máy chấm".
- **Giá trị CoGrade.vn mang lại:**
  - Rút thời gian duyệt và chốt điểm mỗi bài xuống còn **30 giây** trên Bàn Duyệt Bài Split-Screen.
  - **100% White-Label:** Tên lớp, Logo và màu sắc thương hiệu của Thầy/Cô xuất hiện trên phòng thi, link bài chữa và Ảnh Thẻ Zalo Phụ Huynh.
  - Tự động hóa khâu chăm sóc phụ huynh bằng 1 chạm **"Copy Ảnh gửi Zalo"** chuẩn tiếng Việt tự nhiên.

### 1.2. Học sinh luyện thi IELTS Writing (Người dùng không cần tài khoản)
- **Chân dung:** Học sinh cấp 2, cấp 3, sinh viên đại học đang luyện IELTS Academic Task 1 & Task 2.
- **Nỗi đau:** Ngại tạo tài khoản rườm rà; thường viết bài ra giấy vở (như thi giấy) rồi chụp ảnh gửi Zalo cho thầy/cô; bài chữa cũ trên Word/Google Docs rối mắt khó đọc trên điện thoại.
- **Giá trị mang lại:**
  - Vào phòng thi chỉ bằng **1 chạm link** (`/exam/[slug]`), chỉ cần nhập Họ tên là làm bài ngay.
  - Giao diện mô phỏng phòng thi máy tính IELTS chuẩn (đồng hồ đếm ngược, đếm số từ thời gian thực) + hỗ trợ **chụp ảnh vở viết tay (OCR)** đọc chữ nguyên văn.
  - Nhận link bài chữa sạch đẹp (`/report/[slug]`) có highlight 4 màu rõ ràng, giải thích lỗi tiếng Việt dễ hiểu, bài mẫu nâng +1.0 Band giữ nguyên ý của chính mình và Top 5 từ vựng cần học.

### 1.3. Phụ huynh học sinh Việt Nam (Người thụ hưởng báo cáo qua Zalo)
- **Chân dung:** Cha mẹ học sinh đầu tư tiền học IELTS cho con, sử dụng Zalo hàng ngày, đa số không rành các thuật ngữ chuyên ngành tiếng Anh (*Lexical Resource*, *Coherence & Cohesion*).
- **Nỗi đau:** Không biết con làm bài tập về nhà nghiêm túc hay không, điểm số hiện tại ra sao và tuần tới cần kèm con điểm gì.
- **Giá trị mang lại:**
  - Nhận **Ảnh Thẻ Báo Cáo dọc tỷ lệ 4:5 (`1080×1350px`)** hiển thị sắc nét ngay trong khung chat Zalo mà không cần phóng to hay mở web lạ.
  - Ngôn ngữ **100% tiếng Việt đời thường, lịch sự, tận tâm** gồm 3 khối: *Thái độ & Chuyên cần*, *Điểm sáng hôm nay* và *Mục tiêu tuần tới*.

> Xem phân tích chi tiết ma trận phân quyền vai trò tại [`ke-hoach/01-doi-tuong-su-dung.md`](ke-hoach/01-doi-tuong-su-dung.md).

---

## PHẦN 2: CÁC CHỨC NĂNG VÀ TÍNH NĂNG (FEATURES & MODULES)

Hệ thống được quy hoạch thành **4 Module lõi** cộng với **Hệ thống Xác thực, Lưu trữ CSDL Thật, Phân quyền UI, Bảo mật 12 Tầng & Hiệu năng 7 Tầng**.

### 2.1. Module A — Core AI Engine (Pipeline 4 AI Agents Chấm IELTS Chuẩn IDP/BC)
- **Agent 1 (`ocrAgent`):** Chuyển ảnh chụp bài viết tay sang văn bản theo quy tắc **Verbatim Transcription** (tuyệt đối không tự sửa lỗi chính tả/ngữ pháp của học sinh, giữ nguyên bố cục chia đoạn; tự nhận diện ảnh mờ/không đọc được để báo `UNREADABLE_IMAGE` mà không trừ lượt chấm).
- **Agent 2 (`examinerAgent`):** Chấm điểm & phân tích 2 tiêu chí **Task Achievement / Task Response (TA/TR)** và **Coherence & Cohesion (CC)** theo đúng phân nhánh Task 1 (bắt lỗi thiếu Overview, ý kiến cá nhân) vs Task 2 (bắt lỗi thiếu vế đề bài, thiếu từ < 250 từ), áp dụng quy tắc chống chấm nương tay (*Anti-Inflation Rule*).
- **Agent 3 (`linguistAgent`):** Chạy song song (`Promise.all`) với Agent 2 để chấm **Lexical Resource (LR)** & **Grammatical Range and Accuracy (GRA)**, trích xuất 8–18 chú thích `inlineAnnotations` (4 loại: `GRAMMAR_ERROR`, `VOCAB_UPGRADE`, `COHERENCE_TIP`, `PRAISE`), viết lại bài nâng **+1.0 Band** giữ nguyên ý tưởng học sinh và chọn lọc **Top 5 từ vựng học thuật**.
- **Agent 4 (`parentReportAgent`):** Soạn 3 khối nhận xét tiếng Việt tự nhiên cho Phụ huynh (`studentAttitudeVi`, `keyStrengthVi`, `nextWeekFocusVi`).
- **Tính toán & Hậu kiểm bằng Code TypeScript:**
  - Công thức tính `overallBand` chuẩn IDP/BC (`Math.round(((tr + cc + lr + gra) / 4) * 2) / 2`) — không để LLM tự cộng.
  - Tự động kiểm duyệt `exactQuote`: Loại bỏ mọi chú thích không khớp chính xác văn bản gốc.

### 2.2. Module B — Teacher Co-Grader Studio (Bàn Duyệt Bài 30 Giây)
- **Bố cục Split-Screen Desktop-First (60% Bài luận / 40% Bảng điều khiển 3 Tabs):**
  - **Cột Trái:** Hiển thị Đề bài thu gọn + Bài viết học sinh dùng font *Source Serif 4* cỡ `17px`, giãn dòng `1.95` với **4 màu highlight an toàn bằng JSX** (Đỏ: Ngữ pháp, Vàng: Nâng cấp từ vựng, Xanh dương: Mạch văn, Xanh lá: Khen ngợi).
  - **Pop-up Duyệt Nhanh 1 Chạm:** Click vào cụm từ được highlight để xem `[Từ gốc] ➔ [Gợi ý sửa]`, giải thích tiếng Việt và bấm **✓ Giữ** / **✎ Sửa** / **✕ Bỏ qua**.
  - **Cột Phải — 3 Tabs:**
    1. *Điểm 4 Tiêu chí:* Chỉnh nhanh từng tiêu chí (bước nhảy `0.5` từ `4.0` đến `9.0`), tự động tính lại `Overall Band` ngay lập tức.
    2. *Bài Nâng Band (+1.0 Rewrite) & Top 5 Vocab:* So sánh và sao chép nhanh.
    3. *Thẻ Báo Cáo Zalo:* Chỉnh trực tiếp 3 dòng nhận xét phụ huynh, xem trước trực tiếp Thẻ `1080×1350px` và bấm **Copy Ảnh gửi Zalo** / **Tải PNG**.
  - **Nút "Lưu bài chấm":** Gọi `PATCH /api/submissions/[id]/approve` lưu `teacherFinalJson` vào PostgreSQL thật, khóa trạng thái `TEACHER_APPROVED` và mở khóa link `/report/[public_report_slug]`.

### 2.3. Module C — Student Exam Room & Zalo Parent Card
- **Phòng Thi Chống Gian Lận (`/exam/[slug]`):**
  - Tải đúng thông tin đề bài từ Supabase theo `share_slug` (kèm màn hình chờ loading mượt mà).
  - 3 bước rõ ràng: Sảnh chờ nhập tên (`lobby`) ➔ Làm bài (`writing`) ➔ Đã nộp (`submitted`).
  - Khóa kỹ thuật trên `<textarea>`: tắt kiểm tra chính tả (`spellCheck={false}`), tắt Grammarly (`data-gramm="false"`), chặn Copy-Paste khi bật `strict_mode`, ghi nhận số lần chuyển tab và **đối chiếu thời gian thực ở phía Server** (`started_at` vs `submitted_at` ký bằng HMAC-SHA256).
  - Hỗ trợ 2 chế độ nộp bài: **Gõ trực tiếp** hoặc **Chụp ảnh vở viết tay (OCR)** có kiểm tra Magic Bytes (PNG/JPEG/WebP ≤ 5MB).
- **Thẻ Báo Cáo Phụ Huynh Zalo (`ZaloParentCard`):**
  - Xuất ảnh độ phân giải 2x (`1080×1350px`, tỷ lệ `4:5` chuẩn hiển thị Zalo di động) bằng `html-to-image` (lazy-load).
  - White-label 100%: Header màu thương hiệu lớp học, tên/logo giáo viên, điểm Overall + 4 tiêu chí, 3 nhận xét tiếng Việt.
- **Trang Báo Cáo Công Khai (`/report/[slug]`):**
  - Chỉ hiển thị bài đã được giáo viên phê duyệt (`TEACHER_APPROVED`), lọc sạch PII (ẩn SĐT phụ huynh, email giáo viên, bản nháp AI chưa duyệt).

### 2.4. Module D — Landing Interactive Demo, Teacher Dashboard, Auth & VietQR Billing
- **Interactive Demo trên Trang chủ (`/`):** Cho giáo viên dán bài viết học sinh và trải nghiệm chấm 4 tiêu chí + xem trước Thẻ Zalo ngay lập tức không cần đăng nhập (Rate limit 2 lượt/IP/24h).
- **Hệ thống Xác thực Giáo viên (`/login`, `/auth/callback`, `/api/auth/register`, `/api/auth/signout`):**
  - Hỗ trợ Email + Mật khẩu và Google OAuth.
  - API đăng ký riêng `POST /api/auth/register` kích hoạt tài khoản tự động (`email_confirm: true`), tránh hoàn toàn lỗi `429: email rate limit exceeded` của Supabase SMTP miễn phí.
  - Real-time Inline Validation trực tiếp dưới ô Email (chặn tên miền gõ thiếu như `test1@g.com`), có trường **Nhập lại mật khẩu** so khớp trực tiếp và nút **Ẩn/Xem mật khẩu**.
- **Teacher Dashboard (`/dashboard`):**
  - Quản lý cấu hình thương hiệu White-label (Tên lớp, màu sắc thương hiệu), tạo đề bài mới & sao chép link phòng thi `/exam/[slug]`, theo dõi hàng đợi bài nộp của học sinh theo thời gian thực và hiển thị trạng thái kết nối DB Supabase.
- **Thanh toán VietQR Tự động (`/dashboard/billing` & `POST /api/webhooks/sepay`):**
  - Tặng **15 lượt** khi đăng ký; Gói nạp lẻ **149.000đ / 60 bài** (không hết hạn); Gói Pro **299.000đ / tháng** (250 bài + White-label đầy đủ).
  - Tạo mã QR kèm nội dung chuyển khoản định danh (`CG[A-F0-9]{8}`), webhook SePay xác thực chữ ký hằng thời gian (`crypto.timingSafeEqual`) và cộng lượt nguyên tử qua RPC PostgreSQL chống cộng tiền 2 lần.
- **Role-Aware Header (`SiteHeader.tsx`):** Tự động biến đổi theo đúng vai trò (Trang chủ có nút *"Dành cho Giáo viên"*, Phòng thi học sinh & Báo cáo phụ huynh ẩn 100% menu quản trị, Dashboard hiển thị menu công việc giáo viên).

> Xem danh sách chi tiết toàn bộ chức năng & tiêu chí nghiệm thu tại [`ke-hoach/02-chuc-nang-va-tinh-nang.md`](ke-hoach/02-chuc-nang-va-tinh-nang.md).

---

## PHẦN 3: FLOW SỬ DỤNG (USER FLOWS & SYSTEM FLOWS)

### 3.1. Luồng Tổng Thể End-to-End (Giáo viên ➔ Học sinh ➔ AI ➔ Phụ huynh)

```mermaid
sequenceDiagram
    actor GV as Giáo viên IELTS
    participant WEB as CoGrade.vn (Next.js)
    participant DB as Supabase PostgreSQL
    participant AI as AI Pipeline (4 Agents)
    actor HS as Học sinh
    actor PH as Phụ huynh (Zalo)

    GV->>WEB: 1. Đăng ký / Đăng nhập (/login)
    WEB->>DB: Tạo tài khoản & tự tặng 15 lượt chấm
    GV->>WEB: 2. Cài thương hiệu lớp & Tạo đề bài mới (/dashboard)
    WEB->>DB: Lưu bảng assignments với share_slug ngẫu nhiên
    GV-->>HS: 3. Gửi link /exam/[slug] qua nhóm Zalo lớp

    HS->>WEB: 4. Mở /exam/[slug] -> Nhập tên -> Bắt đầu thi
    WEB->>DB: Ghi started_at trên Server + cấp HMAC submissionToken
    alt Viết tay trên giấy
        HS->>WEB: Tải ảnh chụp vở (kiểm tra Magic Bytes <= 5MB)
        WEB->>AI: Agent 1 (ocrAgent) đọc nguyên văn bài viết
    else Gõ trực tiếp trên máy
        HS->>WEB: Gõ bài (tắt Spellcheck/Grammarly, chặn Paste)
    end
    HS->>WEB: 5. Bấm Nộp bài
    WEB->>DB: Lưu bài SUBMITTED trước (không bao giờ mất bài)
    WEB->>DB: Trừ 1 credit nguyên tử (deduct_teacher_credit_atomic)
    WEB->>AI: Chạy song song Agent 2 (TR/CC) + Agent 3 (LR/GRA) -> Agent 4 (Phụ huynh)
    AI-->>DB: Lưu ai_draft_json & đổi trạng thái AI_GRADED

    GV->>WEB: 6. Mở Bàn Duyệt Bài 30s (/dashboard/grade/preview?id=...)
    GV->>WEB: Duyệt Pop-up (Giữ/Sửa/Bỏ qua), chỉnh Band & lời phê
    GV->>WEB: 7. Bấm "Lưu bài chấm" (PATCH /api/submissions/[id]/approve)
    WEB->>DB: Tính lại Overall chuẩn IELTS, lưu teacher_final_json (TEACHER_APPROVED)
    GV->>WEB: 8. Bấm "Copy Ảnh gửi Zalo" (1080x1350px) & Copy link /report/[slug]
    GV-->>PH: Gửi ảnh Thẻ Báo Cáo trực tiếp vào Zalo Phụ huynh
    GV-->>HS: Gửi link /report/[slug] để học sinh xem bài chữa & bài nâng Band
```

### 3.2. Luồng Thanh Toán Nạp Lượt VietQR Tự Động (SePay Webhook)

```mermaid
flowchart LR
    A["Giáo viên vào /dashboard/billing<br/>Chọn gói 149K hoặc 299K"] --> B["Hiển thị mã VietQR + nội dung CK<br/>CG + 8 ký tự định danh"]
    B --> C["Giáo viên quét QR chuyển khoản<br/>từ App Ngân hàng VN"]
    C --> D["SePay đẩy Webhook POST /api/webhooks/sepay"]
    D --> E{"Xác thực Header bằng<br/>crypto.timingSafeEqual?"}
    E -- "Sai" --> F["Trả về 401 Unauthorized"]
    E -- "Đúng" --> G["Regex tách mã CGxxxxxxxx<br/>& kiểm tra transferType = in"]
    G --> H["Gọi RPC process_sepay_webhook_atomic<br/>UNIQUE(bank_transaction_id)"]
    H --> I["Cộng lượt chấm + nâng cấp gói Pro<br/>& ghi lịch sử payment_transactions"]
```

> Xem đầy đủ 5 sơ đồ luồng chi tiết (bao gồm luồng Auth, luồng Chấm AI 4 Agents, luồng Phòng thi chống gian lận và luồng Fallback chịu lỗi) tại [`ke-hoach/03-flow-su-dung.md`](ke-hoach/03-flow-su-dung.md).

---

## PHẦN 4: TỔNG HỢP CÁC FILE TRONG `ghi-chu/` & `docs/`

Dự án áp dụng **Quy tắc Bộ nhớ Bền vững (Rule 0)** — mọi quyết định sản phẩm, đặc tả BA, kiểm toán bảo mật 12 tầng và tối ưu hiệu năng đều được ghi chép có hệ thống trong thư mục [`ghi-chu/`](ghi-chu/muc-luc.md) (18 tài liệu) và [`docs/`](docs/):

| Nhóm | File | Vai trò & Nội dung tóm tắt |
| :--- | :--- | :--- |
| **Định hướng & Kiến trúc** | [`ghi-chu/01-quyet-dinh-san-pham.md`](ghi-chu/01-quyet-dinh-san-pham.md) | Chốt ngách Giáo viên IELTS VN, White-label Co-Grader, Thẻ Zalo 4:5 và gói giá 149k/299k |
| | [`ghi-chu/02-kien-truc-multi-agent.md`](ghi-chu/02-kien-truc-multi-agent.md) | Quy hoạch 4 AI Agents trong sản phẩm + 4 SDLC Subagents (BA, Coder, Tester, Security) |
| | [`ghi-chu/03-tieu-chuan-bao-mat.md`](ghi-chu/03-tieu-chuan-bao-mat.md) | **Tiêu chuẩn Bảo mật 12 Tầng (Defense-in-Depth)** áp dụng xuyên suốt mọi API & UI |
| | [`ghi-chu/04-tai-lieu-thuc-thi.md`](ghi-chu/04-tai-lieu-thuc-thi.md) | Tổng hợp 4 tài liệu thực thi cấp thấp khóa hợp đồng giữa các Subagents |
| | [`ghi-chu/05-khoi-tao-bo-khung-code.md`](ghi-chu/05-khoi-tao-bo-khung-code.md) | Khởi tạo Next.js 15, Tailwind, shadcn/ui, Google Fonts & Security Headers Tầng 1 |
| **Đặc tả & Kiểm toán 4 Modules** | [`ghi-chu/06-dac-ta-module-a-ai-engine.md`](ghi-chu/06-dac-ta-module-a-ai-engine.md) | Đặc tả nghiệp vụ & AC cho Module A — AI Engine (4 Agents, IELTS Math, Sanitize) |
| | [`ghi-chu/07-kiem-toan-bao-mat-module-a.md`](ghi-chu/07-kiem-toan-bao-mat-module-a.md) | Kiểm toán Bảo mật 12 Tầng Module A — **APPROVED** (Unit Test 5/5 PASS) |
| | [`ghi-chu/08-dac-ta-module-b-teacher-studio.md`](ghi-chu/08-dac-ta-module-b-teacher-studio.md) | Đặc tả nghiệp vụ & AC cho Module B — Bàn Duyệt Bài 30s (Safe JSX Highlight) |
| | [`ghi-chu/09-kiem-toan-bao-mat-module-b.md`](ghi-chu/09-kiem-toan-bao-mat-module-b.md) | Kiểm toán Bảo mật 12 Tầng Module B — **APPROVED** (Chống XSS 100%) |
| | [`ghi-chu/10-dac-ta-module-c-exam-zalo-card.md`](ghi-chu/10-dac-ta-module-c-exam-zalo-card.md) | Đặc tả Module C (`[AC-C1]`–`[AC-C10]`): Phòng thi chống gian lận, Zalo Card & PII Filter |
| | [`ghi-chu/11-kiem-toan-bao-mat-module-c.md`](ghi-chu/11-kiem-toan-bao-mat-module-c.md) | Kiểm toán Bảo mật 12 Tầng Module C — **APPROVED** (Magic Bytes, HMAC, PII) |
| | [`ghi-chu/12-dac-ta-module-d-demo-billing.md`](ghi-chu/12-dac-ta-module-d-demo-billing.md) | Đặc tả Module D (`[AC-D1]`–`[AC-D9]`): Interactive Demo, Dashboard & SePay VietQR |
| | [`ghi-chu/13-kiem-toan-bao-mat-module-d.md`](ghi-chu/13-kiem-toan-bao-mat-module-d.md) | Kiểm toán Bảo mật 12 Tầng Module D — **APPROVED** (Timing-Safe Webhook, Idempotency) |
| **Hiệu năng, UX & CSDL Thật** | [`ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md`](ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md) | **Tiêu chuẩn Hiệu năng 7 Tầng** (`perf-agent`): `.next-dev` isolation, Turbopack, Pre-Warmer 0–10ms |
| | [`ghi-chu/15-dong-bo-header-dieu-huong-logo.md`](ghi-chu/15-dong-bo-header-dieu-huong-logo.md) | Chuẩn hóa khung Header thống nhất và Logo `CoGrade.vn` quay về Trang chủ |
| | [`ghi-chu/16-lien-thong-du-lieu-e2e-va-nut-luu.md`](ghi-chu/16-lien-thong-du-lieu-e2e-va-nut-luu.md) | Liên thông E2E (Học sinh ➔ Dashboard ➔ Lưu bài chấm ➔ Báo cáo) & rà soát 100% nút bấm |
| | [`ghi-chu/17-dac-ta-supabase-db-auth-that.md`](ghi-chu/17-dac-ta-supabase-db-auth-that.md) | Tích hợp 100% CSDL PostgreSQL thật trên Supabase Cloud, Auth & Hybrid Demo Teacher |
| | [`ghi-chu/18-nang-cap-auth-header-phan-quyen-va-exam-slug.md`](ghi-chu/18-nang-cap-auth-header-phan-quyen-va-exam-slug.md) | Đăng ký Auth bypass SMTP 429, Inline Validation, Pop-up Z-Index, Role-Aware Header & Exam Slug |
| **Tài liệu Thực thi (`docs/`)** | [`docs/MASTER_BLUEPRINT.md`](docs/MASTER_BLUEPRINT.md) | Bản thiết kế tổng thể (Master Blueprint) kiến trúc sản phẩm & nghiệp vụ |
| | [`docs/UI_UX_DESIGN_SYSTEM.md`](docs/UI_UX_DESIGN_SYSTEM.md) | Quy chuẩn giao diện *Academic Editorial Trust*, bảng màu WCAG AA & Zalo Card `1080×1350px` |
| | [`docs/AI_PROMPTS_AND_IELTS_RUBRIC.md`](docs/AI_PROMPTS_AND_IELTS_RUBRIC.md) | Công thức tính Overall chuẩn IDP/BC, chống Prompt Injection & Prompt 4 AI Agents |
| | [`docs/API_AND_ENV_SPEC.md`](docs/API_AND_ENV_SPEC.md) | Đặc tả toàn bộ REST API Routes, Rate Limit, Error Masking & quy tắc `.env` |

> Xem bảng tra cứu chi tiết hơn tại [`ke-hoach/05-tong-hop-ghi-chu.md`](ke-hoach/05-tong-hop-ghi-chu.md).

---

## PHẦN 5: CÔNG NGHỆ SỬ DỤNG (TECH STACK & KIẾN TRÚC)

| Tầng Kiến Trúc | Công nghệ & Thư viện | Mục đích & Điểm nổi bật |
| :--- | :--- | :--- |
| **Framework & Ngôn ngữ** | **Next.js 15.1** (App Router, Turbopack), **React 19**, **TypeScript 5.7** (Strict Mode) | Server Components tối ưu tốc độ, Server Actions, Route Handlers và `instrumentation.ts` Pre-Warmer |
| **UI & Styling** | **Tailwind CSS 3.4**, **shadcn/ui**, **lucide-react**, **Be Vietnam Pro** & **Source Serif 4** | Phong cách *Academic Editorial Trust*, chuẩn tương phản WCAG AA, hiển thị dấu tiếng Việt sắc nét |
| **AI Engine & Validation** | **Vercel AI SDK (`ai` v4)**, **`@ai-sdk/google`** (Gemini 2.5 Flash) / **`@ai-sdk/openai`**, **Zod 3.24** | Structured Output (`generateObject`) ép đúng schema `GradingResultSchema`, chạy song song `Promise.all` |
| **Database, Auth & Storage** | **Supabase** (PostgreSQL + `@supabase/ssr` + `@supabase/supabase-js`) | 6 bảng DDL + 100% **Row Level Security (RLS)** + Triggers tự tặng 15 lượt + **Atomic RPC SQL** chống race condition |
| **Xuất Ảnh Zalo Card** | **html-to-image** (Dynamic Import / Lazy Load) | Chuyển trực tiếp component `ZaloParentCard` sang PNG `pixelRatio: 2` (`1080×1350px`) |
| **Thanh toán Việt Nam** | **VietQR** + **SePay / Casso Webhook** | Tự động gạch nợ & cộng lượt chấm qua chữ ký `crypto.timingSafeEqual` và ràng buộc `UNIQUE(bank_transaction_id)` |
| **Bảo mật (12 Tầng)** | `server-only`, `crypto` (HMAC-SHA256 & `timingSafeEqual`), `nanoid`, HTTP CSP Headers | Chống XSS, SQLi, IDOR, CSRF, Prompt Injection, Wallet Draining, Replay Attack, SSRF & rò rỉ PII |
| **Hiệu năng (7 Tầng)** | `.next-dev` tách biệt `.next`, `staleTimes`, `optimizePackageImports`, `IdleRoutePrefetcher` | Chống lỗi 404 MIME `text/plain`, chuyển trang tức thì `0–10ms`, First Load JS < 150kB |

> Xem kiến trúc chi tiết từng tầng công nghệ, lược đồ CSDL 6 bảng và quy chuẩn bảo mật/hiệu năng tại [`ke-hoach/04-cong-nghe-su-dung.md`](ke-hoach/04-cong-nghe-su-dung.md).
