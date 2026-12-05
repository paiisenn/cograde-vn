import "server-only";

import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import { CreateSkillQuizSchema } from "@/lib/skills/ielts-scoring";

/**
 * GET /api/quizzes?classId=<uuid>
 */
export async function GET(request: Request) {
  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", messageVi: "Vui lòng đăng nhập." } },
      { status: 401 }
    );
  }
  if (role !== "teacher") {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Chỉ Giáo viên có quyền truy cập." } },
      { status: 403 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, data: { quizzes: [] } });
  }

  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId");

  let query = supabase
    .from("skill_quizzes")
    .select(
      "id, class_id, skill, title, time_limit_minutes, share_slug, is_active, questions_json, created_at"
    )
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (classId && /^[0-9a-f-]{36}$/i.test(classId)) {
    query = query.eq("class_id", classId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({
      ok: true,
      data: { quizzes: [], migrationPending: true },
    });
  }

  return NextResponse.json({ ok: true, data: { quizzes: data ?? [] } });
}

/**
 * POST /api/quizzes
 * Creates a new Reading or Listening auto-graded quiz for a class.
 */
export async function POST(request: Request) {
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
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Chỉ Giáo viên có quyền tạo đề." } },
      { status: 403 }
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

  const parsed = CreateSkillQuizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: parsed.error.issues[0]?.message || "Dữ liệu bài tập chưa hợp lệ.",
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

  const shareSlug = `${parsed.data.skill === "READING" ? "rd" : "ls"}-${nanoid(8).toLowerCase()}`;

  const { data, error } = await supabase
    .from("skill_quizzes")
    .insert({
      teacher_id: user.id,
      class_id: parsed.data.classId ?? null,
      skill: parsed.data.skill,
      title: parsed.data.title,
      passage_text: parsed.data.passageText,
      audio_url: parsed.data.audioUrl ?? null,
      questions_json: parsed.data.questions,
      time_limit_minutes: parsed.data.timeLimitMinutes,
      share_slug: shareSlug,
      is_active: true,
    })
    .select(
      "id, class_id, skill, title, time_limit_minutes, share_slug, is_active, questions_json, created_at"
    )
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "MIGRATION_REQUIRED",
          messageVi:
            "Chưa tạo được bài Reading/Listening. Hãy chạy migration 003_v3_2_reading_listening.sql trên Supabase SQL Editor trước.",
        },
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true, data: { quiz: data } }, { status: 201 });
}
