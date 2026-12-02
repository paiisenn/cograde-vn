import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  MAX_OCR_IMAGE_BYTES,
  validateImageMagicBytes,
} from "@/lib/security/magic-bytes";
import { transcribeHandwrittenEssay } from "@/lib/ai/ocr";

const OCR_LIMIT_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

/**
 * POST /api/exam/[slug]/ocr
 * - Rate Limit: 5 req / IP & user / hour (AC-C10)
 * - Verifies student belongs to the active assignment's class (Anti-IDOR)
 * - Checks file.size BEFORE reading into RAM (Anti-OOM DoS)
 * - Validates Magic Bytes (PNG/JPEG/WebP <= 5MB, bans SVG/XML)
 * - Returns HTTP 422 UNREADABLE_IMAGE if OCR returns ERROR_UNREADABLE_IMAGE or < 10 chars
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "FORBIDDEN", messageVi: "Yêu cầu không hợp lệ." },
      },
      { status: 403 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user || role !== "student") {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          messageVi: "Vui lòng đăng nhập tài khoản Học sinh để sử dụng OCR.",
        },
      },
      { status: user ? 403 : 401 }
    );
  }

  const ip = extractClientIp(request.headers);
  const rate = checkRateLimit({
    key: `exam_ocr:${ip}:${user.id}`,
    limit: OCR_LIMIT_PER_HOUR,
    windowMs: HOUR_MS,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          messageVi:
            "Bạn đã tải ảnh quá 5 lần trong giờ này. Vui lòng gõ trực tiếp hoặc thử lại sau.",
        },
      },
      { status: 429 }
    );
  }

  const { slug } = await context.params;
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          messageVi: "Dịch vụ đọc ảnh đang tạm gián đoạn.",
        },
      },
      { status: 503 }
    );
  }

  const [{ data: student }, { data: assignment }] = await Promise.all([
    admin
      .from("students")
      .select("id, class_id")
      .eq("auth_user_id", user.id)
      .maybeSingle(),
    admin
      .from("assignments")
      .select("id, class_id, is_active")
      .eq("share_slug", slug)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  if (!student || !assignment) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "NOT_FOUND",
          messageVi: "Đề thi không tồn tại hoặc đã đóng.",
        },
      },
      { status: 404 }
    );
  }

  if (assignment.class_id && assignment.class_id !== student.class_id) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Bạn không thuộc lớp được giao đề thi này.",
        },
      },
      { status: 403 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: "Vui lòng gửi ảnh theo định dạng multipart/form-data.",
        },
      },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: "Không tìm thấy tệp ảnh (field 'file').",
        },
      },
      { status: 400 }
    );
  }

  // Security Layer 8 (Anti-OOM DoS): Check file size BEFORE buffering into RAM
  if (file.size <= 0) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "EMPTY_FILE",
          messageVi: "Tệp ảnh trống, vui lòng chọn ảnh chụp bài viết hợp lệ.",
        },
      },
      { status: 400 }
    );
  }
  if (file.size > MAX_OCR_IMAGE_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FILE_TOO_LARGE",
          messageVi:
            "Ảnh vượt quá giới hạn 5MB. Vui lòng nén hoặc chụp lại ảnh nhỏ hơn.",
        },
      },
      { status: 413 }
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateImageMagicBytes(bytes, file.name);
  if (!validation.ok || !validation.mimeType) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: validation.code || "INVALID_IMAGE",
          messageVi:
            validation.messageVi ||
            "Ảnh không hợp lệ. Chỉ chấp nhận PNG, JPEG hoặc WebP tối đa 5MB.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const extractedText = await transcribeHandwrittenEssay(
      bytes,
      validation.mimeType
    );

    if (
      extractedText.includes("ERROR_UNREADABLE_IMAGE") ||
      extractedText.trim().length < 10
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "UNREADABLE_IMAGE",
            messageVi:
              "Ảnh bị mờ hoặc không đọc được chữ viết tay. Em hãy chụp rõ hơn dưới ánh sáng tốt hoặc gõ trực tiếp nhé.",
          },
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      ok: true,
      data: {
        text: extractedText,
        mimeType: validation.mimeType,
      },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "OCR_FAILED",
          messageVi:
            "Không thể đọc ảnh lúc này. Em có thể chụp lại rõ hơn hoặc gõ trực tiếp vào khung bài làm.",
        },
      },
      { status: 503 }
    );
  }
}
