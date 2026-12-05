import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import {
  createAdminSupabaseClient,
  deductTeacherCreditAtomic,
} from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config-check";
import { GradeRequestSchema } from "@/lib/ai/safety-and-math";
import { isAiConfigured, runGradingPipeline } from "@/lib/ai/pipeline";

/**
 * POST /api/grade
 * Security Layers:
 * - Layer 2: Zod .strict() validation (essayText 50-5000)
 * - Layer 3: Zero-Trust Teacher Auth (getUser + app_metadata.role)
 * - Layer 4: CSRF Origin Verification
 * - Layer 5: Prompt Injection Defense (<untrusted_student_essay>)
 * - Layer 6: Atomic Credit Deduction AFTER verifying AI/DB readiness
 */
export async function POST(request: Request) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Yêu cầu không hợp lệ từ nguồn bên ngoài.",
        },
      },
      { status: 403 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "UNAUTHORIZED", messageVi: "Vui lòng đăng nhập." },
      },
      { status: 401 }
    );
  }
  if (role !== "teacher") {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Chỉ tài khoản Giáo viên mới có quyền chấm bài trực tiếp.",
        },
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "VALIDATION_ERROR", messageVi: "JSON không hợp lệ." },
      },
      { status: 400 }
    );
  }

  const parsed = GradeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi:
            parsed.error.issues[0]?.message ||
            "Dữ liệu bài viết gửi chấm chưa hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  // Check infrastructure readiness BEFORE deducting teacher credit
  if (!isSupabaseAdminConfigured() || !isAiConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          messageVi:
            "Hệ thống chấm bài đang tạm bảo trì. Lượt chấm của bạn chưa bị trừ, vui lòng thử lại sau.",
        },
      },
      { status: 503 }
    );
  }

  // Atomic credit deduction BEFORE invoking AI providers
  const deduction = await deductTeacherCreditAtomic(user.id);
  if (!deduction.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INSUFFICIENT_CREDITS",
          messageVi:
            "Bạn đã hết lượt chấm bài. Vui lòng nạp thêm gói 149k hoặc nâng cấp Pro 299k.",
        },
      },
      { status: 402 }
    );
  }

  try {
    // Auto-inject saved Teacher Style Note from DB if caller didn't override it
    let resolvedStyleNote = parsed.data.teacherStyleNote;
    if (!resolvedStyleNote) {
      const adminForStyle = createAdminSupabaseClient();
      if (adminForStyle) {
        const { data: teacherRow } = await adminForStyle
          .from("teachers")
          .select("teacher_style_note")
          .eq("id", user.id)
          .maybeSingle();
        if (
          teacherRow &&
          typeof teacherRow.teacher_style_note === "string" &&
          teacherRow.teacher_style_note.trim().length > 0
        ) {
          resolvedStyleNote = teacherRow.teacher_style_note.trim().slice(0, 240);
        }
      }
    }

    const gradingResult = await runGradingPipeline({
      ...parsed.data,
      teacherStyleNote: resolvedStyleNote,
    });

    if (parsed.data.submissionId) {
      const admin = createAdminSupabaseClient();
      if (admin) {
        await admin
          .from("submissions")
          .update({
            ai_draft_json: gradingResult,
            overall_band: gradingResult.overallBand,
            status: "AI_GRADED",
          })
          .eq("id", parsed.data.submissionId)
          .eq("teacher_id", user.id);
      }
    }

    return NextResponse.json({
      ok: true,
      data: {
        grading: gradingResult,
        creditsRemaining: deduction.remaining,
      },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "AI_GRADING_FAILED",
          messageVi: "Hệ thống chấm bài đang quá tải, vui lòng thử lại sau ít phút.",
        },
      },
      { status: 503 }
    );
  }
}
