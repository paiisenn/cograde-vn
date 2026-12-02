import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { normalizeStudentLoginEmail } from "@/lib/auth/validation";
import {
  BulkCreateStudentsSchema,
  SingleStudentInputSchema,
  generateStudentUsername,
  generateTemporaryPassword,
  type SingleStudentInput,
} from "@/lib/classes/student-provisioning";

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

  const { data: students, error } = await supabase
    .from("students")
    .select(
      "id, username, full_name, parent_phone, target_band, must_change_password, created_at"
    )
    .eq("class_id", id)
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể tải danh sách học sinh.",
        },
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, data: { students: students ?? [] } });
}

export async function POST(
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

  const { id: classId } = await context.params;
  if (!UUID_REGEX.test(classId)) {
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
        error: {
          code: "UNAUTHORIZED",
          messageVi: "Chỉ Giáo viên mới được tạo tài khoản học sinh.",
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

  // Accept either `{ students: [...] }` (bulk) or a single student payload
  let studentsToCreate: SingleStudentInput[];
  if (
    body &&
    typeof body === "object" &&
    "students" in (body as Record<string, unknown>)
  ) {
    const parsedBulk = BulkCreateStudentsSchema.safeParse(body);
    if (!parsedBulk.success) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            messageVi:
              parsedBulk.error.issues[0]?.message ||
              "Danh sách học sinh chưa hợp lệ.",
          },
        },
        { status: 400 }
      );
    }
    studentsToCreate = parsedBulk.data.students;
  } else {
    const parsedSingle = SingleStudentInputSchema.safeParse(body);
    if (!parsedSingle.success) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            messageVi:
              parsedSingle.error.issues[0]?.message ||
              "Thông tin học sinh chưa hợp lệ.",
          },
        },
        { status: 400 }
      );
    }
    studentsToCreate = [parsedSingle.data];
  }

  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();
  if (!supabase || !admin) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          messageVi:
            "Dịch vụ cấp tài khoản học sinh đang tạm gián đoạn. Vui lòng thử lại sau.",
        },
      },
      { status: 503 }
    );
  }

  // Verify teacher owns this class (Anti-IDOR)
  const { data: classRow } = await supabase
    .from("classes")
    .select("id, name, class_code")
    .eq("id", classId)
    .eq("teacher_id", user.id)
    .maybeSingle();

  if (!classRow) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "NOT_FOUND",
          messageVi: "Không tìm thấy lớp học hoặc bạn không có quyền thao tác.",
        },
      },
      { status: 404 }
    );
  }

  // Fetch existing usernames globally matching class prefix to prevent cross-teacher UNIQUE collisions
  const classPrefix = String(classRow.class_code).toLowerCase().slice(0, 4);
  const { data: existingRows } = await admin
    .from("students")
    .select("username")
    .like("username", `%_${classPrefix}%`);

  const existingUsernames = new Set<string>(
    (existingRows ?? []).map((r) => String(r.username).toLowerCase())
  );

  const created: Array<{
    id: string;
    username: string;
    fullName: string;
    parentPhone: string | null;
    targetBand: number | null;
    temporaryPassword: string;
  }> = [];
  const failures: Array<{ fullName: string; reason: string }> = [];

  for (const item of studentsToCreate) {
    const username = generateStudentUsername(
      item.fullName,
      String(classRow.class_code),
      existingUsernames
    );
    const temporaryPassword = generateTemporaryPassword(8);
    const syntheticEmail = normalizeStudentLoginEmail(username);

    const { data: authCreated, error: authErr } =
      await admin.auth.admin.createUser({
        email: syntheticEmail,
        password: temporaryPassword,
        email_confirm: true,
        app_metadata: {
          role: "student",
        },
        user_metadata: {
          full_name: item.fullName,
          username,
          class_id: classId,
          teacher_id: user.id,
        },
      });

    if (authErr || !authCreated.user) {
      failures.push({
        fullName: item.fullName,
        reason: "Không thể khởi tạo tài khoản đăng nhập.",
      });
      continue;
    }

    const { data: insertedStudent, error: insertErr } = await admin
      .from("students")
      .insert({
        class_id: classId,
        teacher_id: user.id,
        auth_user_id: authCreated.user.id,
        username,
        full_name: item.fullName,
        parent_phone: item.parentPhone ?? null,
        target_band: item.targetBand ?? null,
        must_change_password: true,
      })
      .select("id, username, full_name, parent_phone, target_band")
      .single();

    if (insertErr || !insertedStudent) {
      // Rollback auth user if student row failed
      await admin.auth.admin.deleteUser(authCreated.user.id);
      failures.push({
        fullName: item.fullName,
        reason: "Không thể lưu hồ sơ học sinh vào lớp.",
      });
      continue;
    }

    created.push({
      id: insertedStudent.id,
      username: insertedStudent.username,
      fullName: insertedStudent.full_name,
      parentPhone: insertedStudent.parent_phone,
      targetBand: insertedStudent.target_band,
      temporaryPassword,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      data: {
        className: classRow.name,
        created,
        failures,
      },
    },
    { status: 201 }
  );
}
