import { redirect, notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ExamRoomClient } from "@/components/exam/ExamRoomClient";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { user, role } = await getAuthenticatedUser();

  if (!user) {
    redirect(`/login?tab=student&redirect=/exam/${encodeURIComponent(slug)}`);
  }
  if (role !== "student") {
    redirect("/dashboard");
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    notFound();
  }

  const [{ data: student }, { data: assignment }] = await Promise.all([
    admin
      .from("students")
      .select("id, full_name, class_id")
      .eq("auth_user_id", user.id)
      .maybeSingle(),
    admin
      .from("assignments")
      .select(
        "id, class_id, title, task_type, prompt_text, time_limit_minutes, strict_mode, is_active"
      )
      .eq("share_slug", slug)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  if (!student || !assignment) {
    notFound();
  }

  if (assignment.class_id && assignment.class_id !== student.class_id) {
    redirect("/student/dashboard");
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="student" />
      <main
        id="main-content"
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <ExamRoomClient
          slug={slug}
          studentName={student.full_name}
          assignment={{
            id: assignment.id,
            title: assignment.title,
            taskType: assignment.task_type as "TASK_1" | "TASK_2",
            promptText: assignment.prompt_text,
            timeLimitMinutes: assignment.time_limit_minutes,
            strictMode: assignment.strict_mode,
          }}
        />
      </main>
    </div>
  );
}
