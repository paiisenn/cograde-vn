import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  QuizQuestionSchema,
  SubmitSkillQuizSchema,
  gradeQuizSubmission,
  type QuizQuestion,
  type SkillType,
} from "@/lib/skills/ielts-scoring";

/**
 * POST /api/quizzes/[slug]/submit
 * Grades a student's Reading or Listening quiz 100% server-side in 0ms
 * and records the attempt in `skill_attempts`.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Yêu cầu không hợp lệ." } },
      { status: 403 }
    );
  }

  const { slug } = await context.params;
  if (!slug || slug.length > 64) {
    return NextResponse.json(
      { ok: false, error: { code: "INVALID_SLUG", messageVi: "Đường dẫn bài tập không hợp lệ." } },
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

  const parsed = SubmitSkillQuizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: parsed.error.issues[0]?.message || "Bài làm chưa hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: { code: "DB_NOT_CONFIGURED", messageVi: "Chưa kết nối cơ sở dữ liệu." } },
      { status: 503 }
    );
  }

  const { data: quiz } = await admin
    .from("skill_quizzes")
    .select("id, teacher_id, class_id, skill, title, questions_json, is_active")
    .eq("share_slug", slug)
    .maybeSingle();

  if (!quiz || !quiz.is_active) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", messageVi: "Bài tập không tồn tại hoặc đã đóng." } },
      { status: 404 }
    );
  }

  const rawQuestions = Array.isArray(quiz.questions_json)
    ? quiz.questions_json
    : [];
  const validQuestions: QuizQuestion[] = [];
  for (const item of rawQuestions) {
    const res = QuizQuestionSchema.safeParse(item);
    if (res.success) validQuestions.push(res.data);
  }

  if (validQuestions.length === 0) {
    return NextResponse.json(
      { ok: false, error: { code: "EMPTY_QUIZ", messageVi: "Đề bài chưa có câu hỏi hợp lệ." } },
      { status: 422 }
    );
  }

  const skill: SkillType =
    quiz.skill === "LISTENING" ? "LISTENING" : "READING";
  const graded = gradeQuizSubmission(
    validQuestions,
    parsed.data.answers,
    skill
  );

  // Resolve authenticated student if signed in
  let studentId: string | null = null;
  let studentName = parsed.data.studentName?.trim() || "Học sinh";

  const { user, role } = await getAuthenticatedUser();
  if (user && role === "student") {
    const { data: stRow } = await admin
      .from("students")
      .select("id, full_name")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (stRow) {
      studentId = String(stRow.id);
      studentName = String(stRow.full_name || studentName);
    }
  }

  await admin.from("skill_attempts").insert({
    quiz_id: quiz.id,
    class_id: quiz.class_id,
    teacher_id: quiz.teacher_id,
    student_id: studentId,
    student_name_input: studentName,
    answers_json: parsed.data.answers,
    correct_count: graded.correctCount,
    total_questions: graded.totalQuestions,
    band_score: graded.bandScore,
    duration_seconds: parsed.data.durationSeconds ?? null,
  });

  return NextResponse.json({
    ok: true,
    data: {
      result: graded,
      studentName,
    },
  });
}
