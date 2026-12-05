import "server-only";

import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  computeClassAnalytics,
  type DashboardAssignmentRow,
  type DashboardClassRow,
  type DashboardStudentRow,
  type DashboardSubmissionRow,
} from "@/lib/dashboard/analytics";

const CreateAssignmentSchema = z
  .object({
    title: z.string().trim().min(2, "Tiêu đề đề bài tối thiểu 2 ký tự.").max(160),
    taskType: z.enum(["TASK_1", "TASK_2"]),
    promptText: z.string().trim().min(10, "Đề bài tối thiểu 10 ký tự.").max(1500),
    classId: z.string().uuid().nullable().optional(),
    timeLimitMinutes: z.number().int().min(10).max(120).default(40),
    strictMode: z.boolean().default(true),
    maxSubmissions: z.number().int().min(1).max(500).default(60),
  })
  .strict();

const UpdateBrandSchema = z
  .object({
    displayName: z.string().trim().min(2, "Tên lớp tối thiểu 2 ký tự.").max(80),
    brandColor: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, "Mã màu phải đúng định dạng Hex (#0F172A)."),
    brandLogoUrl: z
      .string()
      .trim()
      .regex(/^https:\/\/[^\s"'<>]+$/, "Logo URL phải bắt đầu bằng https://")
      .nullable()
      .optional(),
    teacherStyleNote: z
      .string()
      .trim()
      .max(240, "Ghi chú phong cách chấm AI tối đa 240 ký tự.")
      .optional(),
  })
  .strict();

async function requireTeacher() {
  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        {
          ok: false,
          error: {
            code: "UNAUTHORIZED",
            messageVi: "Vui lòng đăng nhập tài khoản giáo viên.",
          },
        },
        { status: 401 }
      ),
    };
  }
  if (role === "student") {
    return {
      errorResponse: NextResponse.json(
        {
          ok: false,
          error: {
            code: "FORBIDDEN",
            messageVi: "Tài khoản học sinh không có quyền truy cập trang giáo viên.",
          },
        },
        { status: 403 }
      ),
    };
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      errorResponse: NextResponse.json(
        {
          ok: false,
          error: {
            code: "INTERNAL_ERROR",
            messageVi: "Chưa kết nối được cơ sở dữ liệu Supabase.",
          },
        },
        { status: 503 }
      ),
    };
  }
  return { user, supabase };
}

export async function GET() {
  const auth = await requireTeacher();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user, supabase } = auth;

  try {
    const [teacherRes, classesRes, studentsRes, assignmentsRes, submissionsRes] =
      await Promise.all([
        supabase
          .from("teachers")
          .select(
            "id, email, display_name, brand_logo_url, brand_color, credits_remaining, plan_tier, plan_expires_at, payment_code"
          )
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("classes")
          .select("id, name, class_code, target_band, is_archived")
          .eq("teacher_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("students")
          .select("id, class_id, full_name, username, target_band")
          .eq("teacher_id", user.id)
          .order("full_name", { ascending: true }),
        supabase
          .from("assignments")
          .select(
            "id, class_id, title, task_type, prompt_text, time_limit_minutes, strict_mode, share_slug, is_active, max_submissions, submissions_count, created_at"
          )
          .eq("teacher_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("submissions")
          .select(
            "id, assignment_id, class_id, student_id, student_name_input, word_count, server_duration_seconds, paste_attempts_blocked, tab_switches_count, overall_band, teacher_final_json, ai_draft_json, public_report_slug, status, created_at"
          )
          .eq("teacher_id", user.id)
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

    const classes = (classesRes.data ?? []) as DashboardClassRow[];
    const students = (studentsRes.data ?? []) as DashboardStudentRow[];
    const assignments = (assignmentsRes.data ?? []) as DashboardAssignmentRow[];
    const submissions = (submissionsRes.data ?? []) as DashboardSubmissionRow[];

    const analytics = computeClassAnalytics(
      classes,
      students,
      assignments,
      submissions
    );

    return NextResponse.json({
      ok: true,
      data: {
        teacher: teacherRes.data,
        classes,
        students,
        assignments,
        submissions,
        analytics,
      },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể tải dữ liệu bảng điều khiển lúc này.",
        },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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

  const auth = await requireTeacher();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user, supabase } = auth;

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

  const parsed = CreateAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi:
            parsed.error.issues[0]?.message || "Thông tin đề bài chưa hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  // Security Layer 3: Cryptographic 16-char share_slug (unpredictable)
  const shareSlug = nanoid(16);

  try {
    const { data, error } = await supabase
      .from("assignments")
      .insert({
        teacher_id: user.id,
        class_id: parsed.data.classId ?? null,
        title: parsed.data.title,
        task_type: parsed.data.taskType,
        prompt_text: parsed.data.promptText,
        time_limit_minutes: parsed.data.timeLimitMinutes,
        strict_mode: parsed.data.strictMode,
        max_submissions: parsed.data.maxSubmissions,
        share_slug: shareSlug,
        is_active: true,
      })
      .select(
        "id, class_id, title, task_type, prompt_text, time_limit_minutes, strict_mode, share_slug, is_active, max_submissions, submissions_count, created_at"
      )
      .single();

    if (error || !data) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "INTERNAL_ERROR",
            messageVi: "Không thể tạo đề bài mới. Vui lòng thử lại.",
          },
        },
        { status: 500 }
      );
    }

    revalidatePath("/dashboard");
    return NextResponse.json({ ok: true, data }, { status: 201 });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Lỗi hệ thống khi tạo đề bài.",
        },
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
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

  const auth = await requireTeacher();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user, supabase } = auth;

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

  const parsed = UpdateBrandSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi:
            parsed.error.issues[0]?.message ||
            "Thông tin thương hiệu chưa hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const baseUpdate = {
      display_name: parsed.data.displayName,
      brand_color: parsed.data.brandColor,
      ...(parsed.data.brandLogoUrl !== undefined
        ? { brand_logo_url: parsed.data.brandLogoUrl }
        : {}),
    };

    const fullUpdate =
      parsed.data.teacherStyleNote !== undefined
        ? { ...baseUpdate, teacher_style_note: parsed.data.teacherStyleNote }
        : baseUpdate;

    const firstAttempt = await supabase
      .from("teachers")
      .update(fullUpdate)
      .eq("id", user.id)
      .select("display_name, brand_color, brand_logo_url, teacher_style_note")
      .single();

    if (!firstAttempt.error && firstAttempt.data) {
      revalidatePath("/dashboard");
      return NextResponse.json({ ok: true, data: firstAttempt.data });
    }

    // Graceful fallback if migration 002 (teacher_style_note column) hasn't been applied yet
    const fallback = await supabase
      .from("teachers")
      .update(baseUpdate)
      .eq("id", user.id)
      .select("display_name, brand_color, brand_logo_url")
      .single();

    if (fallback.error || !fallback.data) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "INTERNAL_ERROR",
            messageVi: "Không thể cập nhật thương hiệu lớp lúc này.",
          },
        },
        { status: 500 }
      );
    }

    revalidatePath("/dashboard");
    return NextResponse.json({
      ok: true,
      data: {
        ...fallback.data,
        teacher_style_note: parsed.data.teacherStyleNote ?? "",
        migrationPending: true,
      },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Lỗi hệ thống khi lưu thương hiệu.",
        },
      },
      { status: 500 }
    );
  }
}
