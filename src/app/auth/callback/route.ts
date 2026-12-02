import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/auth/validation";

/**
 * GET /auth/callback
 * Exchanges Supabase OAuth / Magic Link `code` for a secure server cookie session
 * and redirects to the appropriate role dashboard.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next");

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_code", origin));
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      new URL("/login?error=db_not_configured", origin)
    );
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(new URL("/login?error=oauth_failed", origin));
  }

  const appRole = data.user.app_metadata?.role;
  const isStudentByDomain = Boolean(
    data.user.email?.toLowerCase().endsWith("@student.cograde.vn")
  );
  const role =
    appRole === "student" || isStudentByDomain ? "student" : "teacher";
  const defaultDest = role === "student" ? "/student/dashboard" : "/dashboard";
  const safeNext = sanitizeRedirectPath(requestedNext, defaultDest);

  return NextResponse.redirect(new URL(safeNext, origin));
}
