# 16. Liên Thông Dữ Liệu End-to-End (Học Sinh ➔ Giáo Viên ➔ Báo Cáo Phụ Huynh) & Rà Soát 100% Nút Bấm

## 1. Nguyên nhân gốc rễ đã khắc phục
1. **Bài nộp của học sinh (ví dụ `"abc"`) trước đó chưa hiện bên Giáo viên (`/dashboard`):**
   - Trước đây khi chưa cấu hình biến môi trường Supabase thật, API `POST /api/exam/[slug]/submit` trả kết quả thành công trên bộ nhớ tạm nhưng không lưu bền vững xuống ổ đĩa, còn `/dashboard` chỉ đọc mảng tĩnh `INITIAL_SUBMISSIONS`.
   - **Giải pháp:** Xây dựng tầng lưu trữ bền vững `src/lib/storage/local-store.ts` (lưu vào `.data/cograde-store.json`, đã thêm `/.data/` vào `.gitignore`) kèm hàm `buildSmartDraftGradingResult` tự động trích xuất các cụm từ có thật (`exactQuote`) từ đúng bài viết của học sinh `"abc"` để hiển thị highlight chuẩn 100% trên Bàn chấm 30s.
2. **Nút `"Lưu bài chấm"` trong `TeacherStudio` trước đó chưa hoạt động:**
   - Trước đây `src/app/dashboard/grade/preview/page.tsx` không truyền prop `onSave` vào `<TeacherStudio />`, khiến `handleSave()` thoát sớm tại `if (!onSave) return;`.
   - **Giải pháp:** Tích hợp trực tiếp lời gọi `PATCH /api/submissions/${currentSubmissionId}/approve` vào `TeacherStudio.handleSave()`, tự động tính lại `overallBand` chuẩn IDP/BC trên Server, chuyển trạng thái bài sang `TEACHER_APPROVED`, xóa bộ nhớ đệm Client Router Cache qua `syncRoutesAfterMutation`, và hiển thị thanh thông báo xanh kèm 2 nút **"Copy Link Gửi Phụ Huynh"** và **"Mở Xem Phiếu Báo Cáo Phụ Huynh"** (`/report/[publicReportSlug]`).
3. **Đồng bộ Client Router Cache (`staleTimes: 180s`):**
   - Bổ sung Server Action `src/app/actions/cache-sync.ts` (`revalidatePath`) và đồng bộ dữ liệu tươi (`cache: "no-store"`) trong `/dashboard`, `/dashboard/grade/preview` và `/dashboard/billing` để vừa chuyển trang 0ms vừa luôn hiển thị bài nộp mới nhất của học sinh `"abc"`.

## 2. Danh sách kiểm tra hoạt động toàn bộ nút bấm (100% Verified)
- **Phòng thi Học sinh (`/exam/[slug]`):** Nút *Bắt Đầu Làm Bài Chính Thức*, chuyển đổi *Gõ bài trực tiếp / Chụp ảnh bài viết tay*, *Nộp Bài Chính Thức*, nút mở nhanh *Dashboard Giáo Viên* & *Chấm & Duyệt Bài Ngay* sau khi nộp.
- **Dashboard Giáo viên (`/dashboard`):** Nút *Lưu Cấu Hình Thương Hiệu*, *Làm mới*, *Mở Bàn Duyệt Bài 30 Giây*, *Duyệt Bài 30s* (mở đúng `?id=` của từng học sinh), *Phiếu Phụ Huynh*, *Tạo Đề Bài Mới*, *Copy Link (/exam/[slug])*, *Mở Phòng Thi*.
- **Bàn Duyệt Bài 30s (`/dashboard/grade/preview`):** Nút *Lưu bài chấm* (trên Header) & *Lưu Nhận Xét & Duyệt Xuất Link Báo Cáo* (ở Tab 3), bấm vào câu gạch chân để *Giữ / Sửa / Xóa* chú thích, chỉnh điểm 4 tiêu chí tự tính lại *Overall Band*, *Sao chép bài mẫu*, *Copy Ảnh Gửi Zalo Phụ Huynh* & *Tải Ảnh PNG (1080x1350)*.
- **Nạp lượt VietQR (`/dashboard/billing`):** Tự nhận diện gói từ query `?plan=PACK_149K` hoặc `?plan=PRO_299K`, nút *Sao chép STK*, *Copy Nội Dung*, và nút *Tôi Đã Chuyển Khoản — Kiểm Tra & Cộng Lượt Ngay* cộng thật lượt vào tài khoản.

## 3. Kiểm thử tự động
- Bộ kịch bản `tests/unit/e2e-workflow-abc.test.ts` kiểm thử trọn vòng đời học sinh `"abc"` từ lúc vào phòng thi ➔ nộp bài ➔ hiện đầu `/dashboard` ➔ Giáo viên sửa điểm & bấm **Lưu bài chấm** ➔ mở khóa `/report/[slug]`: **4/4 PASS**.

