import "server-only";

import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import { CreateSpeakingTaskSchema } from "@/lib/speaking/speaking-schema";

/**
 * GET /api/speaking?classId=<uuid>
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
    return NextResponse.json({ ok: true, data: { tasks: [] } });
  }

  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId");

  let query = supabase
    .from("speaking_tasks")
    .select(
      "id, class_id, part, title, prompt_text, cue_card_bullets, prep_seconds, max_record_seconds, share_slug, is_active, created_at"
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
      data: { tasks: [], migrationPending: true },
    });
  }

  return NextResponse.json({ ok: true, data: { tasks: data ?? [] } });
}

/**
 * POST /api/speaking
 * Creates a new IELTS Speaking Part 1 / 2 / 3 task for a class.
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

  const parsed = CreateSpeakingTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: parsed.error.issues[0]?.message || "Dữ liệu đề Speaking chưa hợp lệ.",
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

  const shareSlug = `sp-${nanoid(8).toLowerCase()}`;

  const { data, error } = await supabase
    .from("speaking_tasks")
    .insert({
      teacher_id: user.id,
      class_id: parsed.data.classId ?? null,
      part: parsed.data.part,
      title: parsed.data.title,
      prompt_text: parsed.data.promptText,
      cue_card_bullets: parsed.data.cueCardBullets,
      prep_seconds: parsed.data.prepSeconds,
      max_record_seconds: parsed.data.maxRecordSeconds,
      share_slug: shareSlug,
      is_active: true,
    })
    .select(
      "id, class_id, part, title, prompt_text, cue_card_bullets, prep_seconds, max_record_seconds, share_slug, is_active, created_at"
    )
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "MIGRATION_REQUIRED",
          messageVi:
            "Chưa tạo được đề Speaking. Hãy chạy migration 004_v3_3_speaking_ai.sql trên Supabase SQL Editor trước.",
        },
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true, data: { task: data } }, { status: 201 });
}
