# 📋 BẢN KẾ HOẠCH TỔNG THỂ DỰ ÁN COGRADE.VN (PHIÊN BẢN V2)

> **Tên dự án:** CoGrade.vn — Nền tảng Quản lý Lớp học, Trợ giảng Chấm IELTS Writing 30 Giây & Xuất Thẻ Báo Cáo Phụ Huynh Zalo (White-Label)  
> **Thị trường:** Việt Nam (Giáo viên dạy IELTS tự do & Lớp luyện thi IELTS quy mô nhỏ/vừa)  
> **Trạng thái hiện tại:** Đã hoàn thiện MVP trọn bộ 4 Module (A, B, C, D) trên CSDL thật Supabase PostgreSQL & Auth, vượt qua Kiểm toán Bảo mật 12 Tầng & Hiệu năng 7 Tầng; đã chốt kiến trúc nâng cấp **V2 (Tài khoản Học sinh do Giáo viên tạo + Gói Quản lý Lớp >10 lớp)**.

---

## PHẦN 1: ĐỐI TƯỢNG SỬ DỤNG (TARGET USERS & PERSONAS)

CoGrade.vn phục vụ **3 nhóm người dùng tương tác trong một vòng tròn khép kín**, trong đó **Giáo viên** là khách hàng trả phí trung tâm, **Học sinh** sở hữu tài khoản học tập do giáo viên cấp, và **Phụ huynh** là người thụ hưởng báo cáo giúp tăng uy tín và tỷ lệ giữ chân học viên cho lớp học.

### 1.1. Giáo viên IELTS độc lập & Chủ lớp luyện thi nhỏ/vừa (Khách hàng chính — Prosumer)
- **Chân dung:** Giáo viên IELTS Band 7.5–8.5 dạy online/offline (từ vài lớp nhỏ đến 10–30+ lớp/trung tâm mini, quy mô 15–300 học viên), trực tiếp đứng lớp, quản lý bài tập và chấm bài mỗi tuần.
- **Nỗi đau (Pain Points):**
  - Chấm kỹ một bài Writing Task 2 kèm chỉ lỗi ngữ pháp, gợi ý từ vựng Band 7.0+ và viết lại bài mẫu mất **20–30 phút/bài**; cuối tuần tồn đọng hàng chục bài.
  - Nếu học sinh chỉ điền tên tự do khi nộp bài thì rất dễ gõ sai/trùng tên, không thể thống kê ai chưa nộp bài hay theo dõi biểu đồ tiến bộ điểm số của từng em qua các tuần.
  - Phụ huynh Việt Nam thường xuyên nhắn Zalo hỏi tình hình học tập của con, nhưng giáo viên không kịp viết báo cáo riêng cho từng em.
  - Học sinh làm bài ở nhà thường lén bật Grammarly hoặc copy từ ChatGPT khiến điểm thực tế không phản ánh đúng năng lực.
  - Các công cụ chấm AI phổ thông gắn đầy nhãn "AI" khiến phụ huynh/học sinh cảm giác thầy/cô "giao khoán cho máy chấm".
- **Giá trị CoGrade.vn mang lại:**
  - **Quản lý Lớp & Tài khoản Học sinh gọn nhẹ:** Tạo lớp, tạo danh sách học sinh tự sinh tài khoản đăng nhập ➔ toàn bộ bài làm lưu tập trung theo từng lớp & từng em, thống kê tỷ lệ nộp bài và biểu đồ Band điểm tức thì.
  - **Duyệt bài 30 giây:** Rút thời gian duyệt và chốt điểm mỗi bài xuống còn 30 giây trên Bàn Duyệt Bài Split-Screen.
  - **100% White-Label:** Tên lớp, Logo và màu sắc thương hiệu của Thầy/Cô xuất hiện trên Cổng học sinh, Phòng thi, Link bài chữa và Ảnh Thẻ Zalo Phụ Huynh.
  - **Chăm sóc phụ huynh 1 chạm:** Xuất ảnh báo cáo dọc gửi Zalo chuẩn tiếng Việt tự nhiên.

### 1.2. Học sinh luyện thi IELTS Writing (Sở hữu Tài khoản Học sinh do Giáo viên cấp)
- **Chân dung:** Học sinh cấp 2, cấp 3, sinh viên đại học đang luyện IELTS Academic Task 1 & Task 2 theo lớp của thầy/cô.
- **Nỗi đau:** Không có nơi lưu trữ tập trung các bài Writing đã viết và lịch sử điểm số của bản thân; thường viết bài ra giấy vở rồi chụp ảnh gửi Zalo nên bài cũ trôi mất; bài chữa trên Word/Google Docs rối mắt khó đọc trên điện thoại.
- **Giá trị mang lại:**
  - **Không cần tự đăng ký rườm rà:** Thầy/Cô tạo sẵn tài khoản trong lớp và gửi mã đăng nhập qua Zalo — học sinh chỉ việc đăng nhập 1 lần để sử dụng xuyên suốt khóa học.
  - **Cổng Học Sinh (`/student/dashboard`) & Phòng Thi Chuẩn IELTS (`/exam/[slug]`):** Xem ngay bài tập thầy/cô vừa giao, làm bài với đồng hồ đếm ngược, đếm số từ thời gian thực, hỗ trợ cả **gõ máy trực tiếp** lẫn **chụp ảnh vở viết tay (OCR)**.
  - **Kho bài chữa & Biểu đồ tiến bộ cá nhân:** Mọi bài làm lưu vĩnh viễn vào tài khoản, có highlight 4 màu rõ ràng, giải thích lỗi tiếng Việt dễ hiểu, bài mẫu nâng +1.0 Band giữ nguyên ý của chính mình và Top 5 từ vựng cần học.

### 1.3. Phụ huynh học sinh Việt Nam (Người thụ hưởng báo cáo qua Zalo)
- **Chân dung:** Cha mẹ học sinh đầu tư tiền học IELTS cho con, sử dụng Zalo hàng ngày, đa số không rành các thuật ngữ chuyên ngành tiếng Anh (*Lexical Resource*, *Coherence & Cohesion*).
- **Nỗi đau:** Không biết con có nộp bài đầy đủ không, tiến bộ qua từng tuần ra sao và tuần tới cần kèm con điểm gì.
- **Giá trị mang lại:**
  - Nhận **Ảnh Thẻ Báo Cáo dọc tỷ lệ 4:5 (`1080×1350px`)** hiển thị sắc nét ngay trong khung chat Zalo mà không cần phóng to hay mở web lạ.
  - Ngôn ngữ **100% tiếng Việt đời thường, lịch sự, tận tâm** gồm 3 khối: *Thái độ & Chuyên cần*, *Điểm sáng hôm nay* và *Mục tiêu tuần tới*.

> Xem phân tích chi tiết ma trận phân quyền 3 vai trò tại [`ke-hoach/01-doi-tuong-su-dung.md`](ke-hoach/01-doi-tuong-su-dung.md).

---

## PHẦN 2: CÁC CHỨC NĂNG VÀ TÍNH NĂNG (FEATURES & MODULES)

Hệ thống được quy hoạch thành **5 Trụ cột tính năng**: Quản lý Lớp & Tài khoản Học sinh (V2), 4 Module lõi (A, B, C, D) và Cấu trúc 3 Gói Cước linh hoạt.

### 2.1. Quản Lý Lớp Học, Tài Khoản Học Sinh & Thống Kê Tiến Bộ (Nâng cấp V2)
- **Quản lý Lớp học (`classes`) với cơ chế hạn mức theo gói:**
  - Giáo viên tạo lớp (tên lớp, trình độ mục tiêu, lịch học), giao đề bài trực tiếp cho từng lớp.
  - **Gói Free tạo miễn phí tối đa 10 lớp học**; từ **lớp thứ 11 trở đi** hệ thống yêu cầu nâng cấp lên gói **Class Plus (`99k/tháng`)** hoặc **Giáo Viên Pro (`299k/tháng`)** (kiểm tra chặt ở tầng Server & Database).
- **Tạo Học sinh & Cấp Tài khoản Đăng nhập Tự động (`students`):**
  - Trong mỗi lớp, giáo viên thêm từng học sinh hoặc nhập nhanh danh sách nhiều học sinh.
  - Hệ thống tự động tạo **Tài khoản đăng nhập riêng cho từng học sinh** (tên đăng nhập/mã học viên + mật khẩu tạm thời), cung cấp nút **"Copy Thẻ Tài Khoản gửi Zalo"** và cho phép giáo viên đặt lại mật khẩu khi học sinh quên.
- **Cổng Học Sinh (`/student/dashboard` & `/student/login`):**
  - Học sinh đăng nhập bằng tài khoản thầy/cô cấp để xem danh sách bài tập được giao, trạng thái *Chưa nộp / Đã nộp / Đã có điểm*, lịch sử tất cả bài đã làm và biểu đồ tiến bộ Band điểm cá nhân.
- **Bảng Thống Kê Chính Xác Cho Giáo Viên (`/dashboard`):**
  - Vì mọi bài nộp gắn khóa ngoại `student_id` & `class_id`, giáo viên xem ngay báo cáo từng lớp: tỷ lệ hoàn thành bài tập, danh sách học sinh chưa nộp, điểm trung bình 4 tiêu chí của lớp và biểu đồ tiến bộ từng học sinh theo thời gian.

### 2.2. Module A — Core AI Engine (Pipeline 4 AI Agents Chấm IELTS Chuẩn IDP/BC)
- **Agent 1 (`ocrAgent`):** Chuyển ảnh chụp bài viết tay sang văn bản theo quy tắc **Verbatim Transcription** (tuyệt đối không tự sửa lỗi chính tả/ngữ pháp của học sinh, giữ nguyên chia đoạn; báo `UNREADABLE_IMAGE` nếu ảnh mờ để không trừ oan lượt chấm).
- **Agent 2 (`examinerAgent`):** Chấm điểm & phân tích **TA/TR** và **CC** phân nhánh chặt Task 1 vs Task 2, áp dụng quy tắc chống chấm nương tay (*Anti-Inflation Rule*).
- **Agent 3 (`linguistAgent`):** Chạy song song (`Promise.all`) với Agent 2 để chấm **LR** & **GRA**, trích xuất 8–18 chú thích `inlineAnnotations` (4 loại: `GRAMMAR_ERROR`, `VOCAB_UPGRADE`, `COHERENCE_TIP`, `PRAISE`), viết lại bài nâng **+1.0 Band** giữ nguyên ý học sinh và **Top 5 từ vựng học thuật**.
- **Agent 4 (`parentReportAgent`):** Soạn 3 khối nhận xét tiếng Việt tự nhiên cho Phụ huynh (`studentAttitudeVi`, `keyStrengthVi`, `nextWeekFocusVi`).
- **Tính toán & Hậu kiểm bằng Code TypeScript:** Công thức `overallBand` chuẩn IDP/BC (`Math.round(((tr + cc + lr + gra) / 4) * 2) / 2`) và tự động lọc bỏ mọi `exactQuote` không khớp nguyên văn.

### 2.3. Module B — Teacher Co-Grader Studio (Bàn Duyệt Bài 30 Giây)
- **Bố cục Split-Screen (60% Bài luận / 40% Bảng điều khiển 3 Tabs):**
  - Highlight 4 màu an toàn bằng JSX (cấm `dangerouslySetInnerHTML`), font *Source Serif 4* `17px`, `leading-[1.95]`.
  - Pop-up duyệt lỗi 1 chạm (**✓ Giữ / ✎ Sửa / ✕ Bỏ qua**) neo chính xác không che Header `z-50`.
  - 3 Tabs: *Điểm 4 Tiêu chí* (tự tính lại Overall), *Bài Nâng Band +1.0 & Top 5 Vocab*, *Thẻ Báo Cáo Zalo*.
  - Nút **"Lưu bài chấm"** gọi `PATCH /api/submissions/[id]/approve`, lưu vào tài khoản học sinh (`TEACHER_APPROVED`), cập nhật thống kê lớp và mở khóa `/report/[slug]`.

### 2.4. Module C — Student Exam Room (Đăng Nhập Tài Khoản) & Zalo Parent Card
- **Phòng Thi Chống Gian Lận (`/exam/[slug]`):**
  - Yêu cầu học sinh **đăng nhập tài khoản do giáo viên cấp** (nếu đã đăng nhập sẵn trên trình duyệt thì vào làm bài ngay; bài làm tự động gắn `student_id` & `class_id`).
  - Tải chính xác đề bài từ Supabase theo `share_slug`, khóa chính tả (`spellCheck={false}`), tắt Grammarly (`data-gramm="false"`), chặn Copy-Paste (`strict_mode`), đối chiếu thời gian thực ở Server bằng HMAC-SHA256, hỗ trợ cả **Gõ trực tiếp** lẫn **Chụp ảnh vở viết tay (OCR)** kiểm tra Magic Bytes ≤ 5MB.
- **Thẻ Báo Cáo Phụ Huynh Zalo (`ZaloParentCard` — `1080×1350px`):**
  - Xuất ảnh độ phân giải 2x (tỷ lệ `4:5` chuẩn Zalo di động) bằng `html-to-image` (lazy-load), hỗ trợ **Copy Ảnh trực tiếp** & **Tải PNG**, White-label 100%.
- **Trang Báo Cáo Công Khai (`/report/[slug]`):** Chỉ hiển thị bài đã duyệt (`TEACHER_APPROVED`), lọc sạch 100% PII.

### 2.5. Module D — Landing Demo, Auth, Dashboard & Cấu Trúc 3 Gói Giá (VietQR Tự Động)
- **Interactive Landing Demo (`/`):** Trải nghiệm chấm thử & xem Thẻ Zalo ngay tại trang chủ không cần đăng nhập (Rate limit 2 lượt/IP/24h).
- **Hệ thống Xác thực (`/login`):** Đăng nhập riêng cho **Giáo viên** (Email/Mật khẩu + Google OAuth, API `POST /api/auth/register` bypass lỗi SMTP 429, Real-time Inline Validation, Confirm Password, nút Ẩn/Xem mật khẩu) và **Học sinh** (tài khoản do giáo viên cấp).
- **Role-Aware Header (`SiteHeader.tsx`):** Tự động biến đổi theo đúng vai trò (Khách vãng lai thấy *"Dành cho Giáo viên"*, Học sinh thấy Cổng học sinh / Phòng thi, Phụ huynh thấy Phiếu Báo Cáo, Giáo viên thấy menu công việc).
- **Mô Hình 3 Gói Cước Minh Bạch (`/dashboard/billing` & SePay VietQR Webhook):**

| Gói cước | Giá | Hạn mức Lớp học | Hạn mức Chấm AI | Quyền lợi chính |
| :--- | :--- | :--- | :--- | :--- |
| **1. Gói Khởi Đầu (Free)** | **0đ** | Tối đa **10 lớp học** | Tặng **15 lượt** dùng thử | Tạo lớp, tạo tài khoản học sinh, giao bài, thống kê tiến bộ cơ bản, xuất Thẻ Zalo. |
| **2. Class Plus** *(+ Nạp lẻ AI)* | **99.000đ / tháng** *(Lẻ AI: 149.000đ / 60 bài)* | **Không giới hạn lớp học** (từ lớp 11+) | Dùng lượt có sẵn hoặc mua thêm **Gói Lẻ AI 149k/60 bài** (không hết hạn) | Mở khóa tạo lớp từ lớp thứ 11+, quản lý danh sách học sinh & thống kê nhiều lớp linh hoạt. |
| **3. Giáo Viên Pro (All-in-One)** | **299.000đ / tháng** | **Không giới hạn lớp học** (từ lớp 11+) | **250 lượt chấm AI / tháng** | Không giới hạn lớp (11+) + 250 lượt AI/tháng + **100% White-Label** (Logo/Màu riêng) + Thống kê lớp chuyên sâu. |

> Xem danh sách chi tiết toàn bộ chức năng & tiêu chí nghiệm thu tại [`ke-hoach/02-chuc-nang-va-tinh-nang.md`](ke-hoach/02-chuc-nang-va-tinh-nang.md).

---

## PHẦN 3: FLOW SỬ DỤNG (USER FLOWS & SYSTEM FLOWS)

### 3.1. Luồng Tổng Thể End-to-End V2 (Quản lý Lớp ➔ Tài khoản Học sinh ➔ Chấm AI ➔ Thống kê & Zalo)

```mermaid
sequenceDiagram
    actor GV as Giáo viên IELTS
    participant WEB as CoGrade.vn (Next.js)
    participant DB as Supabase PostgreSQL
    participant AI as AI Pipeline (4 Agents)
    actor HS as Học sinh (Có tài khoản)
    actor PH as Phụ huynh (Zalo)

    GV->>WEB: 1. Đăng ký / Đăng nhập (/login)
    WEB->>DB: Tạo tài khoản GV (Free: tối đa 10 lớp + 15 lượt AI)
    GV->>WEB: 2. Tạo Lớp học mới (/dashboard/classes)
    WEB->>DB: Kiểm tra hạn mức lớp (<= 10 lớp Free; >10 cần Class Plus/Pro)
    GV->>WEB: 3. Tạo danh sách Học sinh trong lớp
    WEB->>DB: Tự sinh tài khoản riêng cho từng Học sinh (username + mật khẩu tạm)
    GV-->>HS: 4. Gửi Thẻ tài khoản & link đề /exam/[slug] qua Zalo lớp

    HS->>WEB: 5. Đăng nhập tài khoản Học sinh -> Vào /student/dashboard hoặc /exam/[slug]
    WEB->>DB: Xác thực student_id thuộc lớp -> Ghi started_at + cấp HMAC token
    alt Viết tay trên giấy
        HS->>WEB: Tải ảnh chụp vở (Magic Bytes <= 5MB)
        WEB->>AI: Agent 1 (ocrAgent) đọc nguyên văn bài viết
    else Gõ trực tiếp trên máy
        HS->>WEB: Gõ bài (tắt Spellcheck/Grammarly, chặn Paste)
    end
    HS->>WEB: 6. Bấm Nộp bài
    WEB->>DB: Lưu bài SUBMITTED gắn chặt student_id & class_id
    WEB->>DB: Trừ 1 credit nguyên tử -> Chạy song song Agent 2 + Agent 3 -> Agent 4
    AI-->>DB: Lưu ai_draft_json (AI_GRADED)

    GV->>WEB: 7. Mở Bàn Duyệt Bài 30s & xem Thống kê Lớp (/dashboard)
    GV->>WEB: Duyệt Pop-up (Giữ/Sửa/Bỏ qua), chỉnh Band & bấm "Lưu bài chấm"
    WEB->>DB: Tính lại Overall chuẩn IELTS, lưu teacher_final_json (TEACHER_APPROVED)
    DB-->>HS: Tự động cập nhật điểm & biểu đồ tiến bộ trên /student/dashboard
    GV-->>PH: 8. Copy Ảnh Thẻ Báo Cáo Zalo (1080x1350) gửi trực tiếp cho Phụ huynh
```

### 3.2. Luồng Kiểm Soát Hạn Mức 10 Lớp & Thanh Toán VietQR 3 Gói

```mermaid
flowchart LR
    A["Giáo viên bấm 'Tạo Lớp Mới'"] --> B{"Số lớp hiện tại >= 10<br/>và gói là Free?"}
    B -- "Không (<10 hoặc đã Plus/Pro)" --> C["Tạo lớp thành công<br/>& cho phép thêm Học sinh"]
    B -- "Có (Lớp thứ 11 ở gói Free)" --> D["Thông báo CLASS_LIMIT_REACHED<br/>Gợi ý nâng cấp tại /dashboard/billing"]
    D --> E["Chọn Class Plus (99K/tháng)<br/>hoặc Pro All-in-One (299K/tháng)<br/>(hoặc nạp lẻ AI 149K/60 bài)"]
    E --> F["Quét VietQR chứa mã CGxxxxxxxx<br/>SePay đẩy Webhook -> timingSafeEqual"]
    F --> G["RPC process_sepay_webhook_atomic<br/>Mở khóa không giới hạn lớp & cộng lượt AI"]
```

> Xem đầy đủ 6 sơ đồ luồng chi tiết tại [`ke-hoach/03-flow-su-dung.md`](ke-hoach/03-flow-su-dung.md).

---

## PHẦN 4: TỔNG HỢP CÁC FILE TRONG `ghi-chu/` & `docs/`

Dự án áp dụng **Quy tắc Bộ nhớ Bền vững (Rule 0)** — toàn bộ quyết định sản phẩm, đặc tả BA, kiểm toán bảo mật 12 tầng và tối ưu hiệu năng được ghi chép trong [`ghi-chu/`](ghi-chu/muc-luc.md) (**19 tài liệu**) và [`docs/`](docs/) (**4 tài liệu**):

| Nhóm | File | Vai trò & Nội dung tóm tắt |
| :--- | :--- | :--- |
| **Định hướng & Kiến trúc** | [`ghi-chu/01-quyet-dinh-san-pham.md`](ghi-chu/01-quyet-dinh-san-pham.md) | Định vị sản phẩm V2: Quản lý lớp & tài khoản học sinh, White-label Co-Grader, Thẻ Zalo & 3 gói Free / Class Plus 99k (+ Lẻ AI 149k) / Pro 299k |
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
| **Hiệu năng, UX, Real DB & V2** | [`ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md`](ghi-chu/14-tieu-chuan-hieu-nang-perf-agent.md) | **Tiêu chuẩn Hiệu năng 7 Tầng** (`perf-agent`): `.next-dev` isolation, Turbopack, Pre-Warmer 0–10ms |
| | [`ghi-chu/15-dong-bo-header-dieu-huong-logo.md`](ghi-chu/15-dong-bo-header-dieu-huong-logo.md) | Chuẩn hóa khung Header thống nhất và Logo `CoGrade.vn` quay về Trang chủ |
| | [`ghi-chu/16-lien-thong-du-lieu-e2e-va-nut-luu.md`](ghi-chu/16-lien-thong-du-lieu-e2e-va-nut-luu.md) | Liên thông E2E (Học sinh ➔ Dashboard ➔ Lưu bài chấm ➔ Báo cáo) & rà soát 100% nút bấm |
| | [`ghi-chu/17-dac-ta-supabase-db-auth-that.md`](ghi-chu/17-dac-ta-supabase-db-auth-that.md) | Tích hợp 100% CSDL PostgreSQL thật trên Supabase Cloud, Auth & Hybrid Demo Teacher |
| | [`ghi-chu/18-nang-cap-auth-header-phan-quyen-va-exam-slug.md`](ghi-chu/18-nang-cap-auth-header-phan-quyen-va-exam-slug.md) | Đăng ký Auth bypass SMTP 429, Inline Validation, Pop-up Z-Index, Role-Aware Header & Exam Slug |
| | [`ghi-chu/19-quyet-dinh-tai-khoan-hoc-sinh-va-goi-lop-plus-pro.md`](ghi-chu/19-quyet-dinh-tai-khoan-hoc-sinh-va-goi-lop-plus-pro.md) | **Quyết định V2:** Tài khoản Học sinh do Giáo viên tạo để thống kê tiến bộ + Cấu trúc 3 gói Free (<=10 lớp) / Class Plus 99k (+ Lẻ AI 149k) / Pro 299k |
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
| **Database, Auth & Storage** | **Supabase** (PostgreSQL + `@supabase/ssr` + `@supabase/supabase-js`) | 6 bảng DDL (có `classes` & `students` gắn tài khoản học sinh V2) + 100% **RLS** + Quota Lớp học (`<= 10` lớp Free) + **Atomic RPC SQL** |
| **Xuất Ảnh Zalo Card** | **html-to-image** (Dynamic Import / Lazy Load) | Chuyển trực tiếp component `ZaloParentCard` sang PNG `pixelRatio: 2` (`1080×1350px`) |
| **Thanh toán Việt Nam** | **VietQR** + **SePay / Casso Webhook** | Tự động gạch nợ & kích hoạt 3 gói (`99K Class Plus`, `149K Lẻ AI`, `299K Pro`) bằng `crypto.timingSafeEqual` & `UNIQUE(bank_transaction_id)` |
| **Bảo mật (12 Tầng)** | `server-only`, `crypto` (HMAC-SHA256 & `timingSafeEqual`), `nanoid`, HTTP CSP Headers | Chống XSS, SQLi, IDOR (cô lập chặt giữa các lớp/học sinh), CSRF, Prompt Injection, Wallet Draining, Replay Attack, SSRF & rò rỉ PII |
| **Hiệu năng (7 Tầng)** | `.next-dev` tách biệt `.next`, `staleTimes`, `optimizePackageImports`, `IdleRoutePrefetcher` | Chống lỗi 404 MIME `text/plain`, chuyển trang tức thì `0–10ms`, First Load JS < 150kB |

> Xem kiến trúc chi tiết từng tầng công nghệ, thiết kế CSDL V2 và quy chuẩn bảo mật/hiệu năng tại [`ke-hoach/04-cong-nghe-su-dung.md`](ke-hoach/04-cong-nghe-su-dung.md).
