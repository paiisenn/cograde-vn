import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import {
  ClassesWorkspace,
  type ClassItem,
} from "@/components/classes/ClassesWorkspace";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

export default async function TeacherClassesPage() {
  const { user, role } = await getAuthenticatedUser();

  if (!user) {
    redirect("/login?redirect=/dashboard/classes");
  }
  if (role === "student") {
    redirect("/student/dashboard");
  }

  let initialClasses: ClassItem[] = [];
  let initialQuota = {
    activeCount: 0,
    limit: 2 as number | null,
    hasUnlimited: false,
    planTier: "free",
  };

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const [{ data: teacher }, { data: classes }] = await Promise.all([
      supabase
        .from("teachers")
        .select("plan_tier, plan_expires_at")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("classes")
        .select(
          "id, name, class_code, target_band, description, is_archived, students(count), assignments(count)"
        )
        .eq("teacher_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    const planTier = (teacher?.plan_tier as string | undefined) ?? "free";
    const planExpiresAt = (teacher?.plan_expires_at as string | null) ?? null;
    const hasUnlimited =
      planTier === "pro" &&
      (!planExpiresAt || new Date(planExpiresAt).getTime() > Date.now());
    const limit = hasUnlimited ? null : planTier === "class_plus" ? 5 : 2;

    initialClasses = (classes ?? []).map((cls) => {
      const rawStudents = cls.students as Array<{ count?: number }> | undefined;
      const rawAssignments = cls.assignments as
        | Array<{ count?: number }>
        | undefined;
      return {
        id: String(cls.id),
        name: String(cls.name),
        class_code: String(cls.class_code),
        target_band: cls.target_band != null ? Number(cls.target_band) : null,
        description: cls.description ? String(cls.description) : null,
        is_archived: Boolean(cls.is_archived),
        student_count: rawStudents?.[0]?.count ?? 0,
        assignment_count: rawAssignments?.[0]?.count ?? 0,
      };
    });

    initialQuota = {
      activeCount: initialClasses.filter((c) => !c.is_archived).length,
      limit,
      hasUnlimited,
      planTier,
    };
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <ClassesWorkspace
          initialClasses={initialClasses}
          initialQuota={initialQuota}
        />
      </main>
    </div>
  );
}
