import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateTemporaryPassword } from "@/lib/classes/student-provisioning";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST /api/classes/[id]/students/[studentId]/reset-password
 * 1-click teacher password reset for a student in their own class (Anti-IDOR).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; studentId: string }> }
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

  const { id: classId, studentId } = await context.params;
  if (!UUID_REGEX.test(classId) || !UUID_REGEX.test(studentId)) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "VALIDATION_ERROR", messageVi: "Mã lớp hoặc học sinh không hợp lệ." },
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
          messageVi: "Chỉ Giáo viên mới được đặt lại mật khẩu học sinh.",
        },
      },
      { status: user ? 403 : 401 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          messageVi: "Dịch vụ đặt lại mật khẩu đang tạm gián đoạn. Vui lòng thử lại sau.",
        },
      },
      { status: 503 }
    );
  }

  // Strict Anti-IDOR check: student must belong to this teacher and class
  const { data: student, error: findErr } = await admin
    .from("students")
    .select("id, auth_user_id, username, full_name")
    .eq("id", studentId)
    .eq("class_id", classId)
    .eq("teacher_id", user.id)
    .maybeSingle();

  if (findErr || !student || !student.auth_user_id) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "NOT_FOUND",
          messageVi: "Không tìm thấy tài khoản học sinh trong lớp của bạn.",
        },
      },
      { status: 404 }
    );
  }

  const newPassword = generateTemporaryPassword(8);
  const { error: updateAuthErr } = await admin.auth.admin.updateUserById(
    student.auth_user_id,
    { password: newPassword }
  );

  if (updateAuthErr) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể đặt lại mật khẩu lúc này. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }

  await admin
    .from("students")
    .update({ must_change_password: true })
    .eq("id", student.id)
    .eq("teacher_id", user.id);

  return NextResponse.json({
    ok: true,
    data: {
      studentId: student.id,
      username: student.username,
      fullName: student.full_name,
      temporaryPassword: newPassword,
    },
  });
}
