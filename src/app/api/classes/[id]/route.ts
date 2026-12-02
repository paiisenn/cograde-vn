import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import { UpdateClassSchema } from "@/lib/classes/student-provisioning";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "VALIDATION_ERROR", messageVi: "Mã lớp không hợp lệ." },
      },
      { status: 400 }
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
        error: { code: "FORBIDDEN", messageVi: "Không có quyền truy cập." },
      },
      { status: 403 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "DB_NOT_CONFIGURED",
          messageVi: "Chưa cấu hình cơ sở dữ liệu.",
        },
      },
      { status: 503 }
    );
  }

  const { data: classRow, error } = await supabase
    .from("classes")
    .select(
      "id, name, class_code, target_band, description, is_archived, created_at, updated_at"
    )
    .eq("id", id)
    .eq("teacher_id", user.id)
    .maybeSingle();

  if (error || !classRow) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "NOT_FOUND", messageVi: "Không tìm thấy lớp học." },
      },
      { status: 404 }
    );
  }

  const { data: students } = await supabase
    .from("students")
    .select(
      "id, username, full_name, parent_phone, target_band, must_change_password, created_at"
    )
    .eq("class_id", id)
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: true });

  return NextResponse.json({
    ok: true,
    data: {
      class: classRow,
      students: students ?? [],
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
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

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "VALIDATION_ERROR", messageVi: "Mã lớp không hợp lệ." },
      },
      { status: 400 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user || role !== "teacher") {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "UNAUTHORIZED", messageVi: "Vui lòng đăng nhập bằng tài khoản Giáo viên." },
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

  const parsed = UpdateClassSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi:
            parsed.error.issues[0]?.message || "Thông tin cập nhật không hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "DB_NOT_CONFIGURED", messageVi: "Chưa cấu hình DB." },
      },
      { status: 503 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.targetBand !== undefined)
    updates.target_band = parsed.data.targetBand;
  if (parsed.data.description !== undefined)
    updates.description = parsed.data.description;
  if (parsed.data.isArchived !== undefined)
    updates.is_archived = parsed.data.isArchived;

  // Security Layer 6: Prevent Free-tier 10-class quota bypass via archive -> create -> unarchive
  if (parsed.data.isArchived === false) {
    const [{ data: teacher }, { count: activeCount }, { data: targetClass }] =
      await Promise.all([
        supabase
          .from("teachers")
          .select("plan_tier, plan_expires_at")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("classes")
          .select("id", { count: "exact", head: true })
          .eq("teacher_id", user.id)
          .eq("is_archived", false),
        supabase
          .from("classes")
          .select("is_archived")
          .eq("id", id)
          .eq("teacher_id", user.id)
          .maybeSingle(),
      ]);

    const planTier = (teacher?.plan_tier as string | undefined) ?? "free";
    const planExpiresAt = (teacher?.plan_expires_at as string | null) ?? null;
    const hasUnlimited =
      (planTier === "pro" || planTier === "class_plus") &&
      (!planExpiresAt || new Date(planExpiresAt).getTime() > Date.now());

    if (
      targetClass?.is_archived &&
      !hasUnlimited &&
      (activeCount ?? 0) >= 10
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "CLASS_LIMIT_REACHED",
            messageVi:
              "Bạn đã đạt giới hạn 10 lớp đang hoạt động của gói Miễn phí. Vui lòng nâng cấp để khôi phục thêm lớp.",
          },
        },
        { status: 402 }
      );
    }
  }

  const { data: updated, error } = await supabase
    .from("classes")
    .update(updates)
    .eq("id", id)
    .eq("teacher_id", user.id)
    .select(
      "id, name, class_code, target_band, description, is_archived, updated_at"
    )
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "NOT_FOUND",
          messageVi: "Không tìm thấy lớp học để cập nhật.",
        },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, data: { class: updated } });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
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

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "VALIDATION_ERROR", messageVi: "Mã lớp không hợp lệ." },
      },
      { status: 400 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user || role !== "teacher") {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "UNAUTHORIZED", messageVi: "Vui lòng đăng nhập." },
      },
      { status: user ? 403 : 401 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "DB_NOT_CONFIGURED", messageVi: "Chưa cấu hình DB." },
      },
      { status: 503 }
    );
  }

  const { error } = await supabase
    .from("classes")
    .delete()
    .eq("id", id)
    .eq("teacher_id", user.id);

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể xóa lớp học lúc này.",
        },
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, data: { deletedId: id } });
}
