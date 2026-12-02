import "server-only";

import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { signExamSessionToken } from "@/lib/security/exam-integrity";

const START_LIMIT_PER_HOUR = 10;
const HOUR_MS = 60 * 60 * 1000;

/**
 * POST /api/exam/[slug]/start
 * - Rate Limit: 10 req / IP / hour (AC-C10)
 * - Requires student auth (`app_metadata.role`), verifies enrollment in class
 * - Creates `STARTED` submission row with 16-char cryptographic `public_report_slug`
 * - Returns tamper-proof HMAC-SHA256 exam session token bound to `student_id`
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

  const ip = extractClientIp(request.headers);
  const rate = checkRateLimit({
    key: `exam_start:${ip}`,
    limit: START_LIMIT_PER_HOUR,
    windowMs: HOUR_MS,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          messageVi: "Bạn thao tác vào phòng thi quá nhanh. Vui lòng thử lại sau.",
        },
      },
      { status: 429 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          messageVi: "Vui lòng đăng nhập tài khoản học sinh để vào phòng thi.",
        },
      },
      { status: 401 }
    );
  }
  if (role !== "student") {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Chỉ tài khoản Học sinh mới có thể bắt đầu làm bài thi.",
        },
      },
      { status: 403 }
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
          messageVi: "Dịch vụ phòng thi đang tạm gián đoạn.",
        },
      },
      { status: 503 }
    );
  }

  const { data: student } = await admin
    .from("students")
    .select("id, class_id, full_name")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!student) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Không tìm thấy hồ sơ học sinh hợp lệ.",
        },
      },
      { status: 403 }
    );
  }

  const { data: assignment } = await admin
    .from("assignments")
    .select(
      "id, teacher_id, class_id, title, task_type, prompt_text, time_limit_minutes, strict_mode, is_active, max_submissions, submissions_count"
    )
    .eq("share_slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!assignment) {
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

  if (assignment.submissions_count >= assignment.max_submissions) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "SUBMISSION_LIMIT_REACHED",
          messageVi: "Đề thi này đã đạt giới hạn số bài nộp.",
        },
      },
      { status: 409 }
    );
  }

  const startedAt = new Date();
  const publicReportSlug = `rp_${nanoid(16)}`;

  const { data: submission, error: createErr } = await admin
    .from("submissions")
    .insert({
      assignment_id: assignment.id,
      teacher_id: assignment.teacher_id,
      class_id: student.class_id,
      student_id: student.id,
      student_name_input: student.full_name,
      essay_text: "",
      word_count: 0,
      started_at: startedAt.toISOString(),
      public_report_slug: publicReportSlug,
      status: "STARTED",
    })
    .select("id, started_at")
    .single();

  if (createErr || !submission) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể khởi tạo phiên thi. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }

  try {
    const examToken = signExamSessionToken({
      submissionId: submission.id,
      assignmentId: assignment.id,
      studentId: student.id,
      startedAtMs: startedAt.getTime(),
    });

    return NextResponse.json(
      {
        ok: true,
        data: {
          submissionId: submission.id,
          examToken,
          startedAt: startedAt.toISOString(),
          timeLimitMinutes: assignment.time_limit_minutes,
          strictMode: assignment.strict_mode,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          messageVi: "Không thể khởi tạo phiên thi bảo mật lúc này.",
        },
      },
      { status: 503 }
    );
  }
}
