import "server-only";

import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

/**
 * GET /api/speaking/submissions/[id]/audio
 * Streams the student's recorded audio from private Supabase Storage (`speaking-audio`)
 * exclusively to the owning Teacher (Zero-Trust Auth + Anti-IDOR).
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, role } = await getAuthenticatedUser();
  if (!user || role !== "teacher") {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", messageVi: "Chỉ Giáo viên có quyền nghe bản thu." } },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", messageVi: "ID không hợp lệ." } },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: { code: "DB_NOT_CONFIGURED", messageVi: "Chưa kết nối lưu trữ." } },
      { status: 503 }
    );
  }

  // Anti-IDOR check: verify this speaking submission belongs to the authenticated teacher
  const { data: sub } = await admin
    .from("speaking_submissions")
    .select("id, teacher_id")
    .eq("id", id)
    .eq("teacher_id", user.id)
    .maybeSingle();

  if (!sub) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", messageVi: "Không tìm thấy bài thu âm." } },
      { status: 404 }
    );
  }

  const { data: fileBlob, error } = await admin.storage
    .from("speaking-audio")
    .download(`${user.id}/${id}`);

  if (error || !fileBlob) {
    return NextResponse.json(
      { ok: false, error: { code: "AUDIO_NOT_FOUND", messageVi: "Bản thu âm không tồn tại trên hệ thống lưu trữ." } },
      { status: 404 }
    );
  }

  const arrayBuffer = await fileBlob.arrayBuffer();
  const contentType = fileBlob.type || "audio/webm";

  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(arrayBuffer.byteLength),
      "Cache-Control": "private, max-age=3600",
    },
  });
}
