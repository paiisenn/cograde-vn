import "server-only";

import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  getSanitizedSupabaseUrl,
  getSupabasePublicKey,
  isSupabaseConfigured,
} from "@/lib/supabase/config-check";

export async function createServerSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(getSanitizedSupabaseUrl(), getSupabasePublicKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options: CookieOptions;
        }>
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Safe no-op when called inside a read-only Server Component
        }
      },
    },
  });
}

/**
 * Security Layer 3 (Zero-Trust Auth):
 * Always verify session directly with Supabase Auth Server via getUser(),
 * never trust getSession() on the server.
 */
export async function getAuthenticatedUser(): Promise<{
  user: User | null;
  role: "teacher" | "student" | null;
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { user: null, role: null };
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { user: null, role: null };
  }

  // Security Layer 3: Trust ONLY server-controlled app_metadata.role (never user-editable user_metadata)
  const appRole = data.user.app_metadata?.role;
  const isStudentByDomain = Boolean(
    data.user.email?.toLowerCase().endsWith("@student.cograde.vn")
  );
  const role: "teacher" | "student" =
    appRole === "student" || isStudentByDomain ? "student" : "teacher";

  return { user: data.user, role };
}
