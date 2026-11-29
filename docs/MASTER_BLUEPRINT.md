# 🚀 Master Blueprint: Solo Startup "CoGrade.vn"
**Trợ giảng Chấm IELTS Writing & Báo cáo Phụ huynh (White-label) cho Giáo viên Việt Nam**

---

## 1. Tóm tắt Định vị Sản phẩm (Product Positioning)

* **Thị trường mục tiêu:** Giáo viên dạy IELTS tự do & Trung tâm luyện thi nhỏ (1–5 giáo viên) tại Việt Nam.
* **Nỗi đau cốt lõi:** Tốn 3–4 tiếng mỗi tối chấm bài Writing (Task 1 & Task 2); học sinh dùng Grammarly/AI gian lận khi làm trên Google Docs; giáo viên ngại/mất thời gian viết báo cáo gửi Zalo cho phụ huynh để giữ chân học sinh và thu học phí.
* **Vũ khí khác biệt (Unfair Advantage):**
  1. **White-label 100%:** Trên phiếu bài chấm và thẻ báo cáo gửi phụ huynh chỉ hiển thị Tên & Logo lớp học của thầy cô — **tuyệt đối không có dòng chữ "Chấm bởi AI"**.
  2. **Frictionless Submission + Anti-Cheat + OCR:** Học sinh nộp bài qua link 1 chạm (khóa Grammarly/Copy-paste) hoặc chụp ảnh vở viết tay.
  3. **1-Click Zalo Parent Card:** Tự động xuất ảnh PNG "Phiếu Đánh Giá & Tiến Độ" bằng Tiếng Việt cực đẹp để thầy cô copy-paste thẳng vào Zalo phụ huynh.

---

## 2. Kiến trúc AI Đa Tác Tử (Multi-Agent Grading Pipeline)

```mermaid
flowchart TD
    A["Học sinh nộp bài (Text hoặc Ảnh chụp vở)"] --> B["Agent 1: OCR & Pre-processor"]
    B -->|Văn bản sạch + Thống kê từ/đoạn| C{"Chạy song song (Promise.all)"}
    C --> D["Agent 2: Examiner (TR & CC)"]
    C --> E["Agent 3: Inline Linguist (LR, GRA & Rewrite)"]
    D --> F["Tổng hợp JSON + Giáo viên duyệt nhanh (30s)"]
    E --> F
    F --> G["Agent 4: Parent Communicator"]
    G --> H["Xuất Link Học Sinh + Ảnh Thẻ Zalo Phụ Huynh"]
```

### Chi tiết nhiệm vụ từng Agent bên trong App:
1. **`Agent 1 - OCR & Pre-processor` (Gemini 2.5 Flash Vision):**
   * Chỉ kích hoạt khi học sinh tải ảnh viết tay. Giữ nguyên chính tả sai của học sinh (không tự động sửa lỗi khi OCR!).
2. **`Agent 2 - Examiner Agent` (Chấm TR & CC):**
   * Phân tích đề bài so với bài làm: Học sinh có trả lời hết các phần của câu hỏi không? Luận điểm có rõ ràng không? Chia đoạn và dùng từ nối (Cohesive devices) có tự nhiên không?
3. **`Agent 3 - Inline Linguist Agent` (Chấm LR & GRA + Inline Highlight + Rewrite):**
   * Trả về mảng các đoạn trích chính xác (`exactQuote`) kèm phân loại:
     * `GRAMMAR_ERROR` (Đỏ: Lỗi ngữ pháp/chính tả bắt buộc sửa)
     * `VOCAB_UPGRADE` (Vàng: Từ vựng Band thấp -> Gợi ý Collocation Band 7.0+)
     * `COHERENCE_TIP` (Xanh dương: Cấu trúc câu rườm rà -> Gợi ý viết lại mạch lạc hơn)
     * `PRAISE` (Xanh lá: Điểm sáng câu văn hay)
   * Viết lại 1 bản **Band +1.0 Sample Rewrite** giữ nguyên 100% ý tưởng gốc của học sinh.
4. **`Agent 4 - Parent Communicator Agent` (Tạo Thẻ Zalo Phụ Huynh):**
   * Tổng hợp điểm số, so sánh với bài trước của học sinh và viết 3 gạch đầu dòng bằng **Tiếng Việt ấm áp, chuyên nghiệp** dành cho phụ huynh không biết tiếng Anh.

---

## 3. Thiết kế Database (Supabase PostgreSQL)

1. **`teachers` (Hồ sơ Giáo viên & White-label):**
   * `id` (uuid, PK), `email`, `display_name` (VD: "IELTS Ms. Lan"), `brand_logo_url`, `brand_color` (mã màu chủ đạo trên phiếu báo cáo), `credits_remaining` (mặc định tặng `15` khi mới đăng ký), `plan_tier` (`free` | `credit_pack` | `pro_monthly`), `plan_expires_at`.
2. **`classes` (Lớp học):**
   * `id`, `teacher_id`, `name` (VD: "IELTS Intensive T7-CN"), `class_code` (mã 6 ký tự).
3. **`students` (Học sinh trong lớp - dùng để theo dõi tiến độ):**
   * `id`, `class_id`, `full_name`, `parent_phone` (tuỳ chọn), `target_band`.
4. **`assignments` (Đề bài giao):**
   * `id`, `teacher_id`, `class_id`, `task_type` (`TASK_1` | `TASK_2`), `prompt_text`, `prompt_image_url` (cho biểu đồ Task 1), `time_limit_minutes`, `strict_mode` (boolean - khoá copy/paste & Grammarly), `share_slug` (link ngắn gửi Zalo).
5. **`submissions` (Bài nộp & Kết quả chấm):**
   * `id`, `assignment_id`, `student_id`, `student_name_input`, `essay_text`, `handwritten_image_url`, `word_count`, `duration_seconds`, `ai_draft_json` (`jsonb`), `teacher_final_json` (`jsonb`), `overall_band`, `status` (`SUBMITTED` | `AI_GRADED` | `TEACHER_APPROVED`).
6. **`payment_transactions` (Tự động nạp qua Webhook SePay/Casso):**
   * `id`, `teacher_id`, `amount_vnd`, `package_type` (`PACK_149K` | `PRO_299K`), `transfer_code` (VD: `COGRADE 8392`), `status`.

---

## 4. Mô hình Giá (Pricing & Unit Economics)
* **Chi phí vốn API AI:** ~150đ – 500đ / bài chấm.
* **Gói Dùng thử:** Tặng ngay **15 lượt chấm miễn phí** khi đăng ký bằng Google.
* **Gói Nạp Lẻ (Credit Pack):** **149.000đ / 60 lượt chấm** (không giới hạn thời gian).
* **Gói Chuyên Nghiệp (Pro Subscription):** **299.000đ / tháng** (250 lượt chấm/tháng + Mở khóa gắn Logo & Màu thương hiệu riêng lên Thẻ Báo Cáo Phụ Huynh).

---

## 5. Lộ trình Thực chiến 14 Ngày (6h Vibe Code + 6h Marketing)

* **Ngày 1–2:** Khởi tạo Next.js + Supabase + `GradingResultSchema`. Dùng **Agent A** làm xong API chấm bài + OCR trả về JSON chuẩn.
* **Ngày 3–4:** Dùng **Agent B** dựng giao diện Inline Highlight Editor cho giáo viên duyệt bài và **Agent C** dựng Component xuất ảnh **Thẻ Báo Cáo Phụ Huynh Zalo**.
* **Ngày 5–6:** Làm trang **Interactive Demo ngay trên Landing Page** (không cần đăng nhập vẫn dán thử được 1 bài IELTS và tải về Thẻ Báo Cáo có tên cô giáo).
* **Ngày 7:** Làm luồng Link nộp bài cho học sinh (`/exam/[slug]`) + Google Login cho giáo viên (tặng 15 lượt).
* **Ngày 8–9:** Tích hợp VietQR + SePay Webhook.
* **Ngày 10–14:** Chiến dịch săn 20 giáo viên đầu tiên trên Threads & Group Giáo viên IELTS bằng cách tạo sẵn Thẻ Báo Cáo mang tên cô giáo và gửi tặng kèm 15 bài chấm miễn phí.
