import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import {
  TeacherDashboardClient,
  type TeacherProfileData,
} from "@/components/dashboard/TeacherDashboardClient";
import {
  computeClassAnalytics,
  type DashboardAssignmentRow,
  type DashboardClassRow,
  type DashboardStudentRow,
  type DashboardSubmissionRow,
} from "@/lib/dashboard/analytics";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

export default async function TeacherDashboardPage() {
  const { user, role } = await getAuthenticatedUser();

  if (!user) {
    redirect("/login?redirect=/dashboard");
  }
  if (role === "student") {
    redirect("/student/dashboard");
  }

  let teacher: TeacherProfileData = {
    email: user.email || "",
    display_name:
      (user.user_metadata?.full_name as string | undefined) ||
      "Giáo viên IELTS",
    brand_color: "#0F172A",
    brand_logo_url: null,
    teacher_style_note: "",
    credits_remaining: 15,
    plan_tier: "free",
    payment_code: "CG00000000",
  };
  let classes: DashboardClassRow[] = [];
  let students: DashboardStudentRow[] = [];
  let assignments: DashboardAssignmentRow[] = [];
  let submissions: DashboardSubmissionRow[] = [];
  let dbConnected = false;

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    dbConnected = true;
    const [teacherRes, classesRes, studentsRes, assignmentsRes, submissionsRes] =
      await Promise.all([
        supabase
          .from("teachers")
          .select(
            "email, display_name, brand_color, brand_logo_url, credits_remaining, plan_tier, payment_code"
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

    if (teacherRes.data) {
      teacher = {
        ...(teacherRes.data as TeacherProfileData),
        teacher_style_note: "",
      };
    }

    // Safely load optional V3.1 teacher_style_note column if migration 002 is applied
    const styleNoteRes = await supabase
      .from("teachers")
      .select("teacher_style_note")
      .eq("id", user.id)
      .maybeSingle();
    if (!styleNoteRes.error && styleNoteRes.data?.teacher_style_note) {
      teacher.teacher_style_note = String(styleNoteRes.data.teacher_style_note);
    }
    classes = (classesRes.data ?? []) as DashboardClassRow[];
    students = (studentsRes.data ?? []) as DashboardStudentRow[];
    assignments = (assignmentsRes.data ?? []) as DashboardAssignmentRow[];
    submissions = (submissionsRes.data ?? []) as DashboardSubmissionRow[];
  }

  const analytics = computeClassAnalytics(
    classes,
    students,
    assignments,
    submissions
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />
      <TeacherDashboardClient
        initialTeacher={teacher}
        initialClasses={classes}
        initialAssignments={assignments}
        initialSubmissions={submissions}
        initialAnalytics={analytics}
        dbConnected={dbConnected}
      />
    </div>
  );
}
