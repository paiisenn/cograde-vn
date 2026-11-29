# 📋 Đặc Tả Kỹ Thuật & Nghiệp Vụ Module B — Teacher Co-Grader Studio (CoGrade.vn)

**Mã Module:** `MODULE-B-TEACHER-STUDIO`  
**Vai trò phụ trách:** `ba-agent` (Business Analyst) ➔ Bàn giao cho `coder-agent`, `tester-agent`, `security-agent`  
**Ngày lập:** 2026-10-27  

---

## 1. Mục Tiêu Nghiệp Vụ
Xây dựng giao diện "Bàn Duyệt Bài 30 Giây" (`TeacherStudio`) dành cho Giáo viên IELTS trên máy tính (Desktop-first). Cho phép giáo viên rà soát nhanh toàn bộ gợi ý sửa lỗi của AI, điều chỉnh điểm 4 tiêu chí, biên tập bài viết nâng band và hoàn thiện nhận xét trước khi gửi cho phụ huynh/học sinh.

---

## 2. Kiến Trúc Màn Hình & Trải Nghiệm Người Dùng (UX Flow)

Thiết kế **Split-Screen 2 Cột Cố Định Chiều Cao (`h-[calc(100vh-64px)]`)**:

### Cột Trái (60% Chiều Rộng — Vùng Đọc Bài Luận):
1. **Thanh Header Đề Bài Thu Gọn:** Hiển thị loại bài (`Task 1` / `Task 2`), Đề bài (có nút thu gọn / mở rộng) và Thống kê nhanh: Số từ (`Word Count`), Điểm Overall tạm tính.
2. **Tờ Giấy Bài Viết (`Paper Canvas`):**
   - Font chữ: `Source Serif 4`, kích thước `17px`, khoảng cách dòng rộng `leading-[1.95]`.
   - Inline Highlight màu 4 loại chú thích:
     - `GRAMMAR_ERROR`: Nền hồng đỏ (`bg-rose-50 text-rose-950 underline decoration-rose-500`).
     - `VOCAB_UPGRADE`: Nền vàng cam (`bg-amber-50 text-amber-950 underline decoration-amber-500`).
     - `COHERENCE_TIP`: Nền xanh dương (`bg-sky-50 text-sky-950 underline decoration-dashed decoration-sky-500`).
     - `PRAISE`: Nền xanh lá cây (`bg-emerald-50 text-emerald-950 underline decoration-emerald-500`).
3. **Annotation Popover / Card:** Khi click vào một cụm từ highlight:
   - Hiển thị loại lỗi + Badge màu tương ứng.
   - `[Từ gốc trong bài]` ➔ `[Từ gợi ý sửa/nâng cấp]`.
   - Lời giải thích tiếng Việt ngắn gọn.
   - 3 Nút thao tác nhanh của Giáo viên:
     - **`✓ Giữ` (Accept):** Đánh dấu chấp nhận gợi ý.
     - **`✎ Sửa` (Edit):** Cho phép giáo viên tự gõ lại từ thay thế hoặc lời giải thích theo ý mình.
     - **`✕ Bỏ qua` (Delete/Ignore):** Loại bỏ highlight này khỏi kết quả bài chấm.

### Cột Phải (40% Chiều Rộng — Bảng Điều Khiển 3 Tabs):
- **Tab 1: Điểm 4 Tiêu Chí (IELTS Rubric Scoring):**
  - Thanh chọn điểm nhanh 4 tiêu chí (`TR`, `CC`, `LR`, `GRA`), bước nhảy `0.5` từ `4.0` đến `9.0`.
  - Tự động gọi `calculateIeltsOverallBand` để cập nhật lại `Overall Band` ngay lập tức khi giáo viên thay đổi bất kỳ tiêu chí nào.
  - Danh sách Điểm mạnh & Điểm cần cải thiện tiếng Việt (cho phép giáo viên chỉnh sửa hoặc thêm bớt).
- **Tab 2: Bài Nâng Band (+1.0 Rewrite) & Top 5 Từ Vựng:**
  - Hiển thị bài viết mẫu nâng band để giáo viên copy hoặc cho học sinh đọc tham khảo.
  - 5 thẻ từ vựng đắt giá kèm nghĩa tiếng Việt và câu ví dụ trong ngữ cảnh bài viết.
- **Tab 3: Xem Trước Thẻ Báo Cáo Zalo (Parent Card Preview):**
  - Hiển thị preview thu nhỏ của Thẻ Báo Cáo Zalo (chuẩn tỷ lệ 4:5).
  - Cho phép giáo viên biên tập nhanh 3 dòng nhận xét tiếng Việt: `studentAttitudeVi`, `keyStrengthVi`, `nextWeekFocusVi`.
  - Nút lớn **"Lưu & Xuất Thẻ Báo Cáo Zalo"**.

---

## 3. Tiêu Chí Nghiệm Thu Đánh Số (Acceptance Criteria)

- **[AC-B1] Tuyệt đối không dùng `dangerouslySetInnerHTML` (Bảo mật Tầng 1):** Thuật toán highlight bài viết phải phân tích `essayText` và `inlineAnnotations` thành mảng `TextSegment[]` và render bằng JSX thuần để React tự động escape 100% mã độc XSS.
- **[AC-B2] Xử lý chính xác vị trí Highlight không chồng lấn:** Thuật toán phân đoạn văn bản phải xử lý đúng thứ tự xuất hiện của các `exactQuote`, không làm mất ký tự hay lệch vị trí dấu câu của bài gốc.
- **[AC-B3] Tương tác 3 nút trên từng Annotation:** Giáo viên có thể bấm Giữ (`Accept`), Sửa (`Edit`), Bỏ qua (`Delete/Ignore`) trên từng lỗi, trạng thái dữ liệu `GradingResult` tự động đồng bộ.
- **[AC-B4] Tự động tính lại Overall Band thời gian thực:** Khi giáo viên thay đổi điểm của bất kỳ tiêu chí nào trong 4 tiêu chí, `Overall Band` phải tự động tính lại chuẩn IDP/BC bằng hàm `calculateIeltsOverallBand`.
- **[AC-B5] Chuẩn Typography Academic:** Font giao diện dùng `Be Vietnam Pro`, vùng đọc bài luận dùng `Source Serif 4` cỡ chữ 17px, khoảng cách dòng `leading-[1.95]`.
- **[AC-B6] Đồng bộ State 2 chiều (Bidirectional Selection):** Click vào 1 highlight trên bài viết sẽ mở popover tương ứng; click vào lỗi từ danh sách bên phải sẽ cuộn và highlight từ tương ứng trên bài viết.
- **[AC-B7] Lưu kết quả và cảnh báo khi có thay đổi chưa lưu:** Cho phép giáo viên lưu trạng thái duyệt bài vào cơ sở dữ liệu Supabase.
