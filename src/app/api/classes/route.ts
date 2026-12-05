import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import { createClassWithQuotaCheck } from "@/lib/supabase/admin";
import { CreateClassSchema } from "@/lib/classes/student-provisioning";

const FREE_CLASS_LIMIT = 2;
const PACK_CLASS_LIMIT = 5;

export async function GET() {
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
        error: {
          code: "FORBIDDEN",
          messageVi: "Chỉ tài khoản Giáo viên mới truy cập được danh sách lớp.",
        },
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
          messageVi: "Chưa cấu hình kết nối cơ sở dữ liệu.",
        },
      },
      { status: 503 }
    );
  }

  const [{ data: teacher }, { data: classes, error: classesError }] =
    await Promise.all([
      supabase
        .from("teachers")
        .select("plan_tier, plan_expires_at, credits_remaining")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("classes")
        .select(
          "id, name, class_code, target_band, description, is_archived, created_at, updated_at, students(count)"
        )
        .eq("teacher_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  if (classesError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể tải danh sách lớp học. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }

  const planTier = (teacher?.plan_tier as string | undefined) ?? "free";
  const planExpiresAt = (teacher?.plan_expires_at as string | null) ?? null;
  const isProActive =
    planTier === "pro" &&
    (!planExpiresAt || new Date(planExpiresAt).getTime() > Date.now());
  const classLimit = isProActive
    ? null
    : planTier === "class_plus"
      ? PACK_CLASS_LIMIT
      : FREE_CLASS_LIMIT;

  const formattedClasses = (classes ?? []).map((cls) => {
    const rawStudents = cls.students as Array<{ count?: number }> | undefined;
    const studentCount = rawStudents?.[0]?.count ?? 0;
    return {
      id: cls.id,
      name: cls.name,
      class_code: cls.class_code,
      target_band: cls.target_band,
      description: cls.description,
      is_archived: cls.is_archived,
      created_at: cls.created_at,
      updated_at: cls.updated_at,
      student_count: studentCount,
    };
  });

  const activeCount = formattedClasses.filter((c) => !c.is_archived).length;

  return NextResponse.json({
    ok: true,
    data: {
      classes: formattedClasses,
      quota: {
        activeCount,
        limit: classLimit,
        hasUnlimited: isProActive,
        planTier,
      },
    },
  });
}

export async function POST(request: Request) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Yêu cầu không hợp lệ từ nguồn bên ngoài.",
        },
      },
      { status: 403 }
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
        error: {
          code: "FORBIDDEN",
          messageVi: "Chỉ tài khoản Giáo viên mới được tạo lớp học.",
        },
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: "Dữ liệu gửi lên không đúng định dạng JSON.",
        },
      },
      { status: 400 }
    );
  }

  const parsed = CreateClassSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi:
            parsed.error.issues[0]?.message || "Thông tin lớp học chưa hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  const result = await createClassWithQuotaCheck({
    teacherId: user.id,
    name: parsed.data.name,
    targetBand: parsed.data.targetBand ?? null,
    description: parsed.data.description ?? null,
  });

  if (!result.ok) {
    if (result.code === "CLASS_LIMIT_REACHED") {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "CLASS_LIMIT_REACHED",
            messageVi: `Bạn đã đạt giới hạn ${result.limit ?? FREE_CLASS_LIMIT} lớp ở gói Miễn phí. Vui lòng nâng cấp gói Class Plus hoặc Pro để mở không giới hạn lớp.`,
            activeCount: result.activeCount ?? FREE_CLASS_LIMIT,
            limit: result.limit ?? FREE_CLASS_LIMIT,
          },
        },
        { status: 402 }
      );
    }

    if (result.code === "DB_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "SERVICE_UNAVAILABLE",
            messageVi: "Dịch vụ lưu trữ đang tạm gián đoạn. Vui lòng thử lại sau.",
          },
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error: {
          code: result.code || "INTERNAL_ERROR",
          messageVi: "Không thể tạo lớp học lúc này. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      data: {
        class: result.classData,
      },
    },
    { status: 201 }
  );
}
