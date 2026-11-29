# 🧭 Đồng Bộ Header Toàn Hệ Thống & Logo Điều Hướng Về Trang Chủ (2026-10-28)

## 1. Yêu cầu của Founder / Người dùng
1. *"header của các trang không đồng nhất, tôi muốn header trang có thể bấm vào logo để quay về trang chủ"*
2. *"bỏ phần hiển thi tên trang đi như là bảng điều khiển hay là Bàn Duyệt Bài 30s • Nguyễn Minh Quân (Lớp IELTS Master 7., ...... ở trang exam và report vẫn chưa có logo cograde"*

## 2. Quy chuẩn UI/UX Bất biến cho Header Toàn Hệ Thống (`SiteHeader.tsx`)
1. **Không hiển thị tên trang phụ (`pageTitle` / `pageSubtitle`) hay badge phụ kế bên Logo:**
   - Góc trái trên cùng của `<SiteHeader />` **chỉ hiển thị duy nhất** Logo `CG CoGrade.vn` bọc trong `<Link href="/">` để không bao giờ đẩy lệch hoặc làm tràn thanh điều hướng ở giữa.
   - Thông tin tên học sinh trong `TeacherStudio.tsx` được đặt gọn ở thanh thông tin đề bài bên dưới (`Đề bài chính thức • Nguyễn Minh Quân...`).
2. **Cố định 1 khung container duy nhất (`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`):**
   - Không dùng `fullWidth` lệch nhau giữa các trang; đảm bảo khi người dùng bấm chuyển qua lại giữa cả 6 trang (`Trang chủ`, `Dashboard`, `Bàn chấm 30s`, `Nạp lượt`, `Phòng thi mẫu`, `Báo cáo mẫu`), vị trí của Logo `CG CoGrade.vn` và 6 nút menu điều hướng đứng cố định tuyệt đối từng pixel.
3. **Đưa `<SiteHeader />` (kèm Logo `CG CoGrade.vn`) lên đầu cả 6 trang (bao gồm `/exam/[slug]` và `/report/[slug]`):**
   - Cả `/exam/[slug]` (ở cả 3 bước `lobby`, `writing`, `submitted`) và `/report/[slug]` (ở cả màn hình báo cáo, chờ duyệt, không tìm thấy) đều gắn `<SiteHeader />` trên cùng để luôn có Logo `CG CoGrade.vn` bấm về trang chủ và thanh menu điều hướng đồng nhất.
   - Phần thông tin thương hiệu Lớp của Giáo viên (`{teacherBrandName}`) được hiển thị ở thanh Sub-bar ngay bên dưới `<SiteHeader />` và bên trong Thẻ Báo Cáo Zalo (`ZaloParentCard` 1080×1350).

## 3. Liên Thông Luồng Dữ Liệu End-to-End Thực Tế & Xóa Bỏ Mọi Nút Bấm Chết (`src/lib/storage/local-store.ts`)
1. **Kho lưu trữ Server-side bền vững (`.data/cograde-store.json`):**
   - Mọi thao tác trên hệ thống đều được lưu trữ thực vào `.data/cograde-store.json` thông qua `src/lib/storage/local-store.ts` (`import "server-only"` ở dòng 1).
2. **Luồng Học sinh nộp bài ➔ Hiện ngay ở Dashboard ➔ Giáo viên chấm & Lưu bài ➔ Mở Phiếu Báo Cáo Phụ Huynh:**
   - Khi học sinh (ví dụ tên `"abc"`) nộp bài tại `/exam/[slug]`, API `POST /api/exam/[slug]/submit` gọi `createOrSubmitLocalExam(...)` để tạo bản nháp chấm thông minh (`buildSmartDraftGradingResult` bóc tách câu thực tế của học sinh làm `exactQuote` cho `inlineAnnotations`) và đẩy bài nộp lên đầu danh sách ở `/dashboard`.
   - Tại `/dashboard`, nút **"Duyệt Bài 30s"** mở `/dashboard/grade/preview?id=${sub.id}` với đúng bài văn và tên học sinh vừa nộp.
   - Tại Bàn Chấm 30s (`TeacherStudio.tsx` & `ParentCardPreviewPanel.tsx`), nút **"Lưu bài chấm"** và nút **"Lưu Nhận Xét & Duyệt Xuất Link Báo Cáo"** gọi trực tiếp `PATCH /api/submissions/${submissionId}/approve` để tính lại `overallBand` chuẩn IELTS, lưu `teacherFinalJson`, chuyển trạng thái sang `TEACHER_APPROVED` và hiển thị thanh công cụ **"Copy Link Gửi Phụ Huynh"** + **"Mở Xem Phiếu Báo Cáo Phụ Huynh"** (`/report/${publicReportSlug}`).
