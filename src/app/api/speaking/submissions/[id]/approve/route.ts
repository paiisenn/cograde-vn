import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  ApproveSpeakingSubmissionSchema,
  calculateSpeakingOverallBand,
} from "@/lib/speaking/speaking-schema";

/**
 * PATCH /api/speaking/submissions/[id]/approve
 * Teacher reviews & approves a Speaking submission in 30s, unlocking the Band score for the student.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Yêu cầu không hợp lệ." } },
      { status: 403 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", messageVi: "Vui lòng đăng nhập." } },
      { status: 401 }
    );
  }
  if (role !== "teacher") {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Chỉ Giáo viên có quyền duyệt bài." } },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", messageVi: "ID bài nói không hợp lệ." } },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", messageVi: "JSON không hợp lệ." } },
      { status: 400 }
    );
  }

  const parsed = ApproveSpeakingSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: parsed.error.issues[0]?.message || "Dữ liệu chấm chưa hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: { code: "DB_NOT_CONFIGURED", messageVi: "Chưa kết nối cơ sở dữ liệu." } },
      { status: 503 }
    );
  }

  const evalData = parsed.data.evaluation;
  const computedOverall = calculateSpeakingOverallBand(
    evalData.criteria.fc.band,
    evalData.criteria.lr.band,
    evalData.criteria.gra.band,
    evalData.criteria.pr.band
  );

  const finalPayload = {
    ...evalData,
    overallBand: computedOverall,
  };

  const { data, error } = await supabase
    .from("speaking_submissions")
    .update({
      teacher_final_json: finalPayload,
      transcript_text: finalPayload.transcript,
      overall_band: computedOverall,
      status: "TEACHER_APPROVED",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("teacher_id", user.id)
    .select("id, overall_band, status")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", messageVi: "Không tìm thấy bài nói cần duyệt." } },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    data: {
      id: data.id,
      overallBand: Number(data.overall_band),
      status: data.status,
      evaluation: finalPayload,
    },
  });
}
