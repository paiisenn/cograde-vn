# 🎨 UI/UX Design System & Zalo Parent Card Spec — CoGrade.vn

Tài liệu này khóa cứng ngôn ngữ thiết kế để `coder-agent` (Module B, C, D) xây dựng giao diện đồng nhất, chuẩn thẩm mỹ Giáo dục Học thuật cao cấp — **tuyệt đối tránh giao diện tím neon / gradient lòe loẹt kiểu AI đại trà**.

---

## 1. Triết lý Thiết kế: "Academic Editorial Trust"
* **Cảm xúc chủ đạo:** Đáng tin cậy (như phiếu điểm của Hội đồng Anh / IDP), tinh gọn, dễ đọc chữ dài mà không mỏi mắt, tôn vinh thương hiệu riêng của Giáo viên.
* **Không dùng chữ "AI":** Trên toàn bộ màn hình Học sinh làm bài (`/exam/[slug]`), trang Học sinh xem bài sửa (`/report/[slug]`), và Ảnh Thẻ Báo Cáo Phụ Huynh Zalo **tuyệt đối không xuất hiện từ khóa "AI", "Bot", "Tự động"**.

---

## 2. Typography (Chuẩn Tiếng Việt & Đọc Bài Luận Dài)
Sử dụng `next/font/google`:
1. **Font Giao diện & Thẻ Báo Cáo Tiếng Việt (`--font-sans`):** **`Be Vietnam Pro`** hoặc **`Plus Jakarta Sans`** (weights: `400, 500, 600, 700`).
   * *Lý do:* Thiết kế chuyên biệt cho dấu phụ tiếng Việt (như *ẫ, ệ, ự, ố*), không bị nhảy dòng hay mất dấu khi xuất ra ảnh PNG gửi Zalo.
2. **Font Vùng Đọc & Chấm Bài Luận Tiếng Anh (`--font-essay`):** **`Source Serif 4`** hoặc **`Inter`** cỡ chữ `17px` (`text-[17px]`), giãn dòng rộng **`leading-[1.95]`**.
   * *Lý do:* Khoảng cách dòng `1.95` là bắt buộc để khi highlight màu và gạch chân nhiều dòng liên tiếp không bị dính sát vào nhau.

---

## 3. Bảng Màu Chuẩn (Color Tokens)

### Màu Hệ thống
* **Background chính:** `#F8FAFC` (`slate-50`) — Trắng xám dịu mắt cho giáo viên làm việc ban đêm.
* **Surface (Card / Paper):** `#FFFFFF` kèm viền mảnh `1px solid #E2E8F0` (`slate-200`).
* **Primary Brand (Nút chính & Header):** Deep Academic Navy `#0F172A` (`slate-900`).
* **Accent (Điểm số tốt / Nút Xuất Zalo):** Emerald `#059669` (`emerald-600`).

### 4 Màu Inline Highlight trên Bài Luận (Đạt chuẩn tương phản WCAG AA)
| Loại Annotation (`type`) | Ý nghĩa với Giáo viên/Học sinh | Class Tailwind chuẩn |
| :--- | :--- | :--- |
| `GRAMMAR_ERROR` | Lỗi ngữ pháp / chính tả cần sửa | `bg-rose-50 text-rose-950 decoration-rose-500 underline decoration-2 underline-offset-4` |
| `VOCAB_UPGRADE` | Từ vựng Band thấp ➔ Gợi ý nâng Band 7.0+ | `bg-amber-50 text-amber-950 decoration-amber-500 underline decoration-2 underline-offset-4` |
| `COHERENCE_TIP` | Gợi ý cải thiện liên kết câu / mạch văn | `bg-sky-50 text-sky-950 decoration-sky-500 underline decoration-dashed decoration-2 underline-offset-4` |
| `PRAISE` | Cấu trúc / Collocation đắt giá đáng khen | `bg-emerald-50 text-emerald-950 decoration-emerald-500 underline decoration-2 underline-offset-4` |

---

## 4. Bố cục 3 Màn hình Trọng tâm

### A. Bàn Duyệt Bài 30 Giây của Giáo viên (`Teacher Studio` - Desktop-first)
Thiết kế **Split-Screen 2 cột cố định chiều cao (`h-[calc(100vh-64px)]`)**:
* **Cột Trái (60% chiều rộng - Cuộn độc lập):**
  * Hiển thị Đề bài thu gọn ở trên + Tờ giấy bài viết của học sinh ở dưới.
  * Khi Giáo viên click vào 1 cụm từ được highlight ➔ Hiện Popover ngay bên trên có: `[Từ gốc] ➔ [Từ gợi ý]`, lời giải thích Tiếng Việt, và 3 nút thao tác nhanh: **`✓ Giữ`**, **`✎ Sửa`**, **`✕ Bỏ qua`**.
* **Cột Phải (40% chiều rộng - Bảng điều khiển có 3 Tabs):**
  * **Tab 1 - Điểm 4 Tiêu chí:** 4 thanh chọn điểm nhanh (bước nhảy `0.5` từ `4.0` đến `9.0`), tự động tính lại `Overall Band` ngay khi giáo viên đổi điểm thành phần.
  * **Tab 2 - Bài Nâng Band (+1.0 Rewrite) & Top 5 Vocab.**
  * **Tab 3 - Xem trước Thẻ Báo Cáo Zalo:** Cho phép sửa nhanh 3 dòng nhận xét Tiếng Việt và bấm nút lớn màu xanh **`Copy Ảnh Gửi Zalo Phụ Huynh`**.

### B. Phòng Làm Bài Học Sinh (`/exam/[slug]` - Chống Gian Lận)
* Giao diện mô phỏng phòng thi IELTS trên máy tính (Computer-delivered IELTS):
  * Thanh trên cùng: Tên lớp của Giáo viên, Đồng hồ đếm ngược, Bộ đếm số từ (`Word count: 264 words`).
  * Chuyển đổi linh hoạt 2 chế độ nộp: **[Gõ bài trực tiếp]** hoặc **[Chụp ảnh bài viết tay trên giấy]**.
  * Khóa kỹ thuật bắt buộc trên `<textarea>`: `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="off"`, `data-gramm="false"`, `data-gramm_editor="false"`, `data-enable-grammarly="false"`, và chặn sự kiện `onPaste` khi `strict_mode = true` (hiện thông báo nhẹ nhàng: *"Giáo viên đã bật chế độ tự viết không copy-paste"*).

### C. Đặc tả Kỹ thuật "Ảnh Thẻ Báo Cáo Phụ Huynh Zalo" (`ZaloParentCard`)
* **Kích thước xuất ảnh chuẩn:**
  * Render DOM kích thước cố định **`width: 540px`**, chiều cao tự giãn tối thiểu **`min-height: 675px`** (tỷ lệ `4:5`), xuất bằng `html-to-image` (`toPng` / `toBlob`) với `pixelRatio: 2` ➔ Tạo ra ảnh sắc nét **`1080px × 1350px`**.
  * *Lý do chọn tỷ lệ 4:5:* Trên khung chat Zalo điện thoại (cả iOS và Android), ảnh dọc 4:5 hiển thị to, rõ toàn bộ chữ ngay trong luồng chat mà phụ huynh không cần bấm phóng to!
* **Bố cục 4 phần từ trên xuống của Thẻ Báo Cáo:**
  1. **Header Thương hiệu (White-label):** Nền màu `brand_color` của Giáo viên (mặc định `#0F172A`), bên trái là Logo tròn + Tên lớp (VD: *"LỚP IELTS CÔ MAI ANH"*), bên phải là nhãn *"PHIẾU ĐÁNH GIÁ WRITING"*.
  2. **Thông tin Học sinh & Huy hiệu Điểm Overall:** Họ tên học sinh (hỗ trợ tên tiếng Việt dài tới 35 ký tự tự xuống dòng không vỡ khung), Ngày nộp, Số từ viết được, và Ô điểm lớn **`OVERALL 6.5`** kèm 4 ô nhỏ (`TR 6.5 | CC 6.0 | LR 6.5 | GRA 6.5`).
  3. **3 Khối Nhận xét Tiếng Việt dành riêng cho Phụ huynh:**
     * 📌 **Thái độ & Chuyên cần:** `parentReportCard.studentAttitudeVi`
     * 🌟 **Điểm sáng hôm nay:** `parentReportCard.keyStrengthVi`
     * 🎯 **Mục tiêu tuần tới:** `parentReportCard.nextWeekFocusVi`
  4. **Footer:** *"Chi tiết từng lỗi ngữ pháp & từ vựng đã được gửi qua link bài chữa riêng cho em học sinh."* (Tuyệt đối không in logo CoGrade ở gói Pro!).
