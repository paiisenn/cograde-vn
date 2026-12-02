import "server-only";

import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  calculateIeltsOverallBand,
  GradingResultSchema,
} from "@/lib/schemas/grading";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

const SubmissionIdParamSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/);

const ApproveSubmissionBodySchema = z
  .object({
    teacherFinalJson: GradingResultSchema,
  })
  .strict();

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * PATCH /api/submissions/[id]/approve
 * Security Layers:
 * - Layer 2: Strict Zod schema validation (`zod.strict()`)
 * - Layer 3: Zero-Trust Auth (`getUser()`, teacher-only, `.eq("teacher_id", user.id)`)
 * - Layer 4: CSRF Origin verification
 * - Layer 6: Server-side IELTS Overall Band recalculation (never trust client overallBand)
 * - Layer 10: `import "server-only"` + Error Masking
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  const parsedId = SubmissionIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: "Mã bài nộp không hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: "Dữ liệu gửi lên không đúng định dạng JSON.",
        },
      },
      { status: 400 }
    );
  }

  const parsedBody = ApproveSubmissionBodySchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: "Dữ liệu bài chấm không đúng cấu trúc tiêu chuẩn.",
        },
      },
      { status: 400 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          messageVi: "Vui lòng đăng nhập tài khoản giáo viên để lưu bài chấm.",
        },
      },
      { status: 401 }
    );
  }

  if (role === "student") {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Tài khoản học sinh không có quyền duyệt bài chấm.",
        },
      },
      { status: 403 }
    );
  }

  // Server-side IELTS Overall Band recalculation (never trust client score)
  const rawFinal = parsedBody.data.teacherFinalJson;
  const verifiedOverallBand = calculateIeltsOverallBand(
    rawFinal.criteria.tr.band,
    rawFinal.criteria.cc.band,
    rawFinal.criteria.lr.band,
    rawFinal.criteria.gra.band
  );

  const verifiedFinalJson = {
    ...rawFinal,
    overallBand: verifiedOverallBand,
  };

  // Controlled preview mode for /dashboard/grade/preview
  if (parsedId.data === "preview" || !UUID_REGEX.test(parsedId.data)) {
    return NextResponse.json({
      ok: true,
      data: {
        submissionId: parsedId.data,
        status: "TEACHER_APPROVED",
        overallBand: verifiedOverallBand,
        publicReportSlug: "demo",
      },
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Chưa kết nối được cơ sở dữ liệu.",
        },
      },
      { status: 503 }
    );
  }

  try {
    const { data, error } = await supabase
      .from("submissions")
      .update({
        teacher_final_json: verifiedFinalJson,
        overall_band: verifiedOverallBand,
        status: "TEACHER_APPROVED",
      })
      .eq("id", parsedId.data)
      .eq("teacher_id", user.id)
      .select("id, public_report_slug, overall_band, status")
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "NOT_FOUND",
            messageVi: "Không tìm thấy bài nộp thuộc quyền quản lý của bạn.",
          },
        },
        { status: 404 }
      );
    }

    revalidatePath("/dashboard");
    revalidatePath(`/report/${data.public_report_slug}`);

    return NextResponse.json({
      ok: true,
      data: {
        submissionId: data.id,
        status: data.status,
        overallBand: verifiedOverallBand,
        publicReportSlug: data.public_report_slug,
      },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể lưu bài chấm lúc này. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }
}
