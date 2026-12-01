import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Yêu cầu đăng xuất không hợp lệ.",
        },
      },
      { status: 403 }
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }

    const accept = request.headers.get("accept") || "";
    if (accept.includes("application/json")) {
      return NextResponse.json({ ok: true, data: { signedOut: true } });
    }

    const { origin } = new URL(request.url);
    return NextResponse.redirect(new URL("/login", origin), { status: 303 });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          messageVi: "Không thể đăng xuất lúc này. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }
}
