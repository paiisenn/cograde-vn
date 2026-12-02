import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import {
  RegisterTeacherSchema,
  validateEmailRealtime,
} from "@/lib/auth/validation";
import {
  createAdminSupabaseClient,
  // re-checked via isSupabaseAdminConfigured
} from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config-check";

/**
 * POST /api/auth/register
 * Creates a confirmed teacher account via Supabase Admin API (`email_confirm: true`)
 * to bypass Supabase free SMTP 429 rate limits, then triggers `on_auth_user_created`
 * to provision 15 free grading credits + 10-class free tier in `public.teachers`.
 */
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

  // Security Layer 6: Rate-limit auto-confirmed signups (5 / IP / hour)
  const ip = extractClientIp(request.headers);
  const rate = checkRateLimit({
    key: `auth_register:${ip}`,
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          messageVi: "Bạn thao tác đăng ký quá nhanh. Vui lòng thử lại sau 1 giờ.",
        },
      },
      { status: 429 }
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

  const parsed = RegisterTeacherSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: firstIssue || "Thông tin đăng ký chưa hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  const emailCheck = validateEmailRealtime(parsed.data.email);
  if (!emailCheck.valid) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi: emailCheck.messageVi || "Email chưa hợp lệ.",
        },
      },
      { status: 400 }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          messageVi:
            "Hệ thống đăng ký đang tạm bảo trì. Vui lòng thử lại sau ít phút.",
        },
      },
      { status: 503 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể khởi tạo kết nối hệ thống. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }

  try {
    const { data, error } = await admin.auth.admin.createUser({
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      email_confirm: true,
      app_metadata: {
        role: "teacher",
      },
      user_metadata: {
        full_name: parsed.data.fullName,
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
        return NextResponse.json(
          {
            ok: false,
            error: {
              code: "EMAIL_EXISTS",
              messageVi:
                "Email này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập.",
            },
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            messageVi: "Không thể tạo tài khoản với thông tin này. Vui lòng kiểm tra lại.",
          },
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        data: {
          userId: data.user.id,
          email: data.user.email,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Đã xảy ra lỗi hệ thống khi tạo tài khoản. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }
}
