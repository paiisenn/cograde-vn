# Hoàn thiện Bộ Tài liệu Thực thi Cấp thấp (2026-10-27)

Đã bổ sung đầy đủ 4 mảnh ghép kỹ thuật để khóa chặt hợp đồng giữa các Subagents trước khi code:
1. **`supabase/migrations/001_schema_rls_atomic.sql`**: DDL 6 bảng, Trigger tự tặng 15 lượt chấm khi đăng ký, Trigger chặn Client tự sửa `credits_remaining`/`plan_tier`, 100% RLS Policies và 2 hàm RPC nguyên tử (`deduct_teacher_credit_atomic`, `process_sepay_webhook_atomic`).
2. **`docs/UI_UX_DESIGN_SYSTEM.md`**: Ngôn ngữ thiết kế *Academic Editorial Trust*, font `Be Vietnam Pro` + `Source Serif 4`, 4 màu highlight đạt chuẩn WCAG AA, bố cục 2 cột của Teacher Studio và khung ảnh Thẻ Báo Cáo Zalo `1080x1350px` (tỷ lệ 4:5).
3. **`docs/AI_PROMPTS_AND_IELTS_RUBRIC.md`**: Công thức làm tròn điểm Overall bằng code TS (`Math.round(avg * 2) / 2`), hàm bọc chống Prompt Injection `<untrusted_student_essay>`, tiêu chí chấm phân biệt Task 1 (TA - Overview) vs Task 2 (TR), hậu kiểm `exactQuote` và giọng văn tiếng Việt gửi phụ huynh.
4. **`docs/API_AND_ENV_SPEC.md` & `.env.example`**: Quy chuẩn tất cả API Routes, mã lỗi chuẩn hóa che giấu lỗi hệ thống (Error Masking), cơ chế lưu bài trước khi trừ credit để không bao giờ mất bài học sinh, và phân tách biến môi trường Public vs Server-only.
