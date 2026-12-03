import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import {
  getSanitizedSupabaseUrl,
  getSupabasePublicKey,
  isSupabaseConfigured,
} from "@/lib/supabase/config-check";

/**
 * Security Layer 3 (Zero-Trust Auth & Role Isolation):
 * Refreshes Supabase SSR cookies and verifies the user via `supabase.auth.getUser()`
 * (never `getSession()`), enforcing strict separation between Teacher (`/dashboard/**`)
 * and Student (`/student/**`) workspaces.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isTeacherArea = pathname.startsWith("/dashboard");
  const isStudentArea = pathname.startsWith("/student");

  // Security Layer 3 (Fail-Closed): Never allow unauthenticated access to protected areas
  // even if Supabase environment variables are missing or misconfigured.
  if (!isSupabaseConfigured()) {
    if (isTeacherArea || isStudentArea) {
      const loginUrl = new URL("/login", request.url);
      if (isStudentArea) {
        loginUrl.searchParams.set("tab", "student");
      }
      loginUrl.searchParams.set("redirect", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    getSanitizedSupabaseUrl(),
    getSupabasePublicKey(),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options: CookieOptions;
          }>
        ) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (isTeacherArea || isStudentArea)) {
    const loginUrl = new URL("/login", request.url);
    if (isStudentArea) {
      loginUrl.searchParams.set("tab", "student");
    }
    loginUrl.searchParams.set("redirect", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    // Security Layer 3: Never trust user-editable user_metadata.role
    const appRole = user.app_metadata?.role;
    const isStudentByDomain = Boolean(
      user.email?.toLowerCase().endsWith("@student.cograde.vn")
    );
    const role =
      appRole === "student" || isStudentByDomain ? "student" : "teacher";

    if (isTeacherArea && role === "student") {
      return NextResponse.redirect(new URL("/student/dashboard", request.url));
    }

    if (isStudentArea && role === "teacher") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    if (pathname === "/login") {
      return NextResponse.redirect(
        new URL(
          role === "student" ? "/student/dashboard" : "/dashboard",
          request.url
        )
      );
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/student/:path*",
    "/login",
    "/exam/:path*",
  ],
};
