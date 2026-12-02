import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import {
  createAdminSupabaseClient,
  deductTeacherCreditAtomic,
} from "@/lib/supabase/admin";
import { verifyExamSessionToken } from "@/lib/security/exam-integrity";
import { countWords } from "@/lib/ai/safety-and-math";
import { isAiConfigured, runGradingPipeline } from "@/lib/ai/pipeline";

const SUBMIT_LIMIT_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

const ExamSubmitSchema = z
  .object({
    examToken: z.string().min(10).max(1024),
    essayText: z
      .string()
      .trim()
      .min(20, "Bài làm quá ngắn (tối thiểu 20 ký tự).")
      .max(5000, "Bài làm tối đa 5.000 ký tự."),
    pasteAttemptsBlocked: z.number().int().min(0).max(500).default(0),
    tabSwitchesCount: z.number().int().min(0).max(500).default(0),
  })
  .strict();

/**
 * POST /api/exam/[slug]/submit
 * 1. Rate Limit: 5 req / IP / hour (AC-C10)
 * 2. Verifies CSRF, Student Auth, and HMAC-SHA256 examToken bound to `student_id`
 * 3. Atomically transitions `STARTED -> SUBMITTED` (`.eq("status", "STARTED")` prevents Replay Attack!)
 * 4. Atomically increments `assignments.submissions_count` via RPC
 * 5. Persists `SUBMITTED` FIRST so student work is NEVER lost, then deducts credit ONLY if AI is configured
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
    key: `exam_submit:${ip}`,
    limit: SUBMIT_LIMIT_PER_HOUR,
    windowMs: HOUR_MS,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          messageVi: "Bạn thao tác nộp bài quá nhanh. Vui lòng thử lại sau.",
        },
      },
      { status: 429 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user || role !== "student") {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          messageVi: "Vui lòng đăng nhập tài khoản Học sinh để nộp bài.",
        },
      },
      { status: user ? 403 : 401 }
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

  const parsed = ExamSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi:
            parsed.error.issues[0]?.message || "Nội dung nộp bài chưa hợp lệ.",
        },
      },
      { status: 400 }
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
          messageVi: "Dịch vụ nộp bài đang tạm gián đoạn.",
        },
      },
      { status: 503 }
    );
  }

  const [{ data: student }, { data: assignment }] = await Promise.all([
    admin
      .from("students")
      .select("id, full_name, class_id")
      .eq("auth_user_id", user.id)
      .maybeSingle(),
    admin
      .from("assignments")
      .select(
        "id, teacher_id, task_type, prompt_text, is_active, max_submissions, submissions_count"
      )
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
          messageVi: "Không tìm thấy học sinh hoặc đề thi đã đóng.",
        },
      },
      { status: 404 }
    );
  }

  let verified: ReturnType<typeof verifyExamSessionToken>;
  try {
    verified = verifyExamSessionToken(parsed.data.examToken, {
      assignmentId: assignment.id,
      studentId: student.id,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          messageVi: "Hệ thống xác thực phiên thi đang tạm gián đoạn.",
        },
      },
      { status: 503 }
    );
  }

  if (!verified.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_EXAM_TOKEN",
          messageVi:
            "Phiên thi không hợp lệ hoặc đã bị chỉnh sửa. Vui lòng tải lại phòng thi.",
        },
      },
      { status: 403 }
    );
  }

  const submittedAt = new Date();
  const serverDurationSeconds = Math.max(
    0,
    Math.floor((submittedAt.getTime() - verified.payload.startedAtMs) / 1000)
  );
  const wordCount = countWords(parsed.data.essayText);

  // CRITICAL (Anti-Replay Attack): Only transition rows currently in `STARTED` status!
  const { data: savedSubmission, error: saveErr } = await admin
    .from("submissions")
    .update({
      essay_text: parsed.data.essayText,
      word_count: wordCount,
      submitted_at: submittedAt.toISOString(),
      server_duration_seconds: serverDurationSeconds,
      paste_attempts_blocked: parsed.data.pasteAttemptsBlocked,
      tab_switches_count: parsed.data.tabSwitchesCount,
      status: "SUBMITTED",
    })
    .eq("id", verified.payload.submissionId)
    .eq("student_id", student.id)
    .eq("status", "STARTED")
    .select("id, public_report_slug, status")
    .maybeSingle();

  if (saveErr) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể lưu bài nộp. Vui lòng bấm Nộp bài lại.",
        },
      },
      { status: 500 }
    );
  }

  if (!savedSubmission) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "ALREADY_SUBMITTED",
          messageVi: "Bài thi này đã được nộp trước đó và không thể nộp lại.",
        },
      },
      { status: 409 }
    );
  }

  // Atomic assignment submission counter increment
  await admin.rpc("increment_assignment_submissions_atomic", {
    p_assignment_id: assignment.id,
  });

  // Best-effort grading ONLY if AI provider is configured (never waste teacher credits)
  let finalStatus = "SUBMITTED";
  if (isAiConfigured()) {
    const credit = await deductTeacherCreditAtomic(assignment.teacher_id);
    if (credit.ok) {
      try {
        const grading = await runGradingPipeline({
          taskType: assignment.task_type as "TASK_1" | "TASK_2",
          promptText: assignment.prompt_text,
          essayText: parsed.data.essayText,
          studentName: student.full_name,
        });

        await admin
          .from("submissions")
          .update({
            ai_draft_json: grading,
            overall_band: grading.overallBand,
            status: "AI_GRADED",
          })
          .eq("id", savedSubmission.id);

        finalStatus = "AI_GRADED";
      } catch {
        // Essay safely stored as SUBMITTED for teacher review
      }
    }
  }

  // AC-C5: Do NOT expose unapproved draft band score to students
  return NextResponse.json({
    ok: true,
    data: {
      submissionId: savedSubmission.id,
      status: finalStatus,
      wordCount,
      serverDurationSeconds,
    },
  });
}
