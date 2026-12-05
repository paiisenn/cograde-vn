import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

const CreatePromptSchema = z
  .object({
    title: z.string().trim().min(1, "Vui lòng nhập tiêu đề đề bài.").max(160),
    taskType: z.enum(["TASK_1", "TASK_2"]),
    topic: z.string().trim().min(1).max(60).default("General"),
    promptText: z
      .string()
      .trim()
      .min(10, "Nội dung đề bài tối thiểu 10 ký tự.")
      .max(3000),
    sourceType: z
      .enum(["manual", "pdf", "docx", "image", "txt"])
      .default("manual"),
    sourceFilename: z.string().trim().max(180).nullable().optional(),
  })
  .strict();

export interface TeacherSavedPromptItem {
  id: string;
  title: string;
  task_type: "TASK_1" | "TASK_2";
  topic: string;
  prompt_text: string;
  source_type: "manual" | "pdf" | "docx" | "image" | "txt" | "assignment";
  source_filename: string | null;
  created_at: string;
}

/**
 * GET /api/prompts
 * Returns the teacher's saved document/prompt library (`teacher_prompts`)
 * merged with unique past `assignments` so teachers can reuse any past prompt in 1 click.
 */
export async function GET() {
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
    return NextResponse.json({
      ok: true,
      data: { prompts: [], libraryTableReady: false },
    });
  }

  const [libraryRes, assignmentsRes] = await Promise.all([
    supabase
      .from("teacher_prompts")
      .select(
        "id, title, task_type, topic, prompt_text, source_type, source_filename, created_at"
      )
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("assignments")
      .select("id, title, task_type, prompt_text, created_at")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const libraryTableReady = !libraryRes.error;
  const savedPrompts: TeacherSavedPromptItem[] = (libraryRes.data ?? []).map(
    (p) => ({
      id: String(p.id),
      title: String(p.title),
      task_type: p.task_type === "TASK_1" ? "TASK_1" : "TASK_2",
      topic: String(p.topic || "General"),
      prompt_text: String(p.prompt_text),
      source_type:
        (p.source_type as TeacherSavedPromptItem["source_type"]) || "manual",
      source_filename: p.source_filename ? String(p.source_filename) : null,
      created_at: String(p.created_at),
    })
  );

  // Deduplicate past assignments by normalized prompt_text
  const seenPrompts = new Set(
    savedPrompts.map((p) => p.prompt_text.trim().toLowerCase())
  );
  const reusedFromAssignments: TeacherSavedPromptItem[] = [];
  for (const a of assignmentsRes.data ?? []) {
    const key = String(a.prompt_text || "").trim().toLowerCase();
    if (!key || seenPrompts.has(key)) continue;
    seenPrompts.add(key);
    reusedFromAssignments.push({
      id: `asg-${a.id}`,
      title: String(a.title),
      task_type: a.task_type === "TASK_1" ? "TASK_1" : "TASK_2",
      topic: "Đã giao trước đó",
      prompt_text: String(a.prompt_text),
      source_type: "assignment",
      source_filename: null,
      created_at: String(a.created_at),
    });
  }

  return NextResponse.json({
    ok: true,
    data: {
      prompts: [...savedPrompts, ...reusedFromAssignments],
      libraryTableReady,
    },
  });
}

/**
 * POST /api/prompts
 * Saves a prompt into the teacher's personal document library (`teacher_prompts`).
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
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Chỉ Giáo viên có quyền lưu đề." } },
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

  const parsed = CreatePromptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: parsed.error.issues[0]?.message || "Dữ liệu đề bài chưa hợp lệ.",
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

  const { data, error } = await supabase
    .from("teacher_prompts")
    .insert({
      teacher_id: user.id,
      title: parsed.data.title,
      task_type: parsed.data.taskType,
      topic: parsed.data.topic,
      prompt_text: parsed.data.promptText,
      source_type: parsed.data.sourceType,
      source_filename: parsed.data.sourceFilename ?? null,
    })
    .select(
      "id, title, task_type, topic, prompt_text, source_type, source_filename, created_at"
    )
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "MIGRATION_REQUIRED",
          messageVi:
            "Chưa lưu được vào Kho tài liệu (hãy chạy migration 002_v3_1_prompts_and_style.sql trên Supabase). Đề bài vẫn đã được điền sẵn vào form để bạn giao ngay.",
        },
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true, data: { prompt: data } }, { status: 201 });
}

/**
 * DELETE /api/prompts?id=<uuid>
 */
export async function DELETE(request: Request) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Yêu cầu không hợp lệ." } },
      { status: 403 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user || role !== "teacher") {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", messageVi: "Vui lòng đăng nhập." } },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", messageVi: "ID đề không hợp lệ." } },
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

  await supabase
    .from("teacher_prompts")
    .delete()
    .eq("id", id)
    .eq("teacher_id", user.id);

  return NextResponse.json({ ok: true });
}
