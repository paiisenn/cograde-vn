import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import {
  StudentDashboardClient,
  type StudentAssignmentItem,
  type StudentSkillQuizItem,
  type StudentSpeakingTaskItem,
  type StudentSubmissionItem,
} from "@/components/student/StudentDashboardClient";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

export default async function StudentDashboardPage() {
  const { user, role } = await getAuthenticatedUser();

  if (!user) {
    redirect("/login?tab=student&redirect=/student/dashboard");
  }
  if (role !== "student") {
    redirect("/dashboard");
  }

  let studentName =
    (user.user_metadata?.full_name as string | undefined) || "Học sinh";
  let username =
    (user.user_metadata?.username as string | undefined) ||
    user.email?.split("@")[0] ||
    "student";
  let className = "Chưa gắn lớp";
  let targetBand: number | null = null;
  let mustChangePassword = false;
  let assignments: StudentAssignmentItem[] = [];
  let submissions: StudentSubmissionItem[] = [];
  let skillQuizzes: StudentSkillQuizItem[] = [];
  let speakingTasks: StudentSpeakingTaskItem[] = [];

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data: student } = await supabase
      .from("students")
      .select("id, class_id, username, full_name, target_band, must_change_password")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (student) {
      studentName = student.full_name;
      username = student.username;
      targetBand = student.target_band != null ? Number(student.target_band) : null;
      mustChangePassword = Boolean(student.must_change_password);

      const [
        { data: cls },
        { data: classAssignments },
        { data: studentSubs },
        classQuizzesRes,
        studentAttemptsRes,
        classSpeakingRes,
        studentSpeakingSubsRes,
      ] = await Promise.all([
        supabase
          .from("classes")
          .select("name")
          .eq("id", student.class_id)
          .maybeSingle(),
        supabase
          .from("assignments")
          .select("id, title, task_type, share_slug, time_limit_minutes")
          .eq("class_id", student.class_id)
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("submissions")
          .select(
            "id, assignment_id, word_count, overall_band, status, public_report_slug, created_at"
          )
          .eq("student_id", student.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("skill_quizzes")
          .select("id, skill, title, share_slug, time_limit_minutes")
          .eq("class_id", student.class_id)
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("skill_attempts")
          .select("quiz_id, correct_count, total_questions, band_score")
          .eq("student_id", student.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("speaking_tasks")
          .select("id, part, title, share_slug, max_record_seconds")
          .eq("class_id", student.class_id)
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("speaking_submissions")
          .select("task_id, overall_band, status")
          .eq("student_id", student.id)
          .order("created_at", { ascending: false }),
      ]);

      if (cls?.name) className = cls.name;

      const subByAssignment = new Map<
        string,
        {
          status: string;
          overall_band: number | null;
          public_report_slug: string;
        }
      >();
      const titleByAssignment = new Map<string, string>();

      for (const a of classAssignments ?? []) {
        titleByAssignment.set(a.id, a.title);
      }

      for (const s of studentSubs ?? []) {
        // Ignore incomplete STARTED sessions so students can re-enter exam room
        if (s.status === "STARTED") continue;
        if (!subByAssignment.has(s.assignment_id)) {
          subByAssignment.set(s.assignment_id, {
            status: s.status,
            // AC-C5: Only reveal band score AFTER teacher approves
            overall_band:
              s.status === "TEACHER_APPROVED" && s.overall_band != null
                ? Number(s.overall_band)
                : null,
            public_report_slug: s.public_report_slug,
          });
        }
      }

      assignments = (classAssignments ?? []).map((a) => {
        const sub = subByAssignment.get(a.id);
        let status: "NOT_SUBMITTED" | "SUBMITTED" | "GRADED" = "NOT_SUBMITTED";
        if (sub) {
          status =
            sub.status === "TEACHER_APPROVED" ? "GRADED" : "SUBMITTED";
        }
        return {
          id: a.id,
          title: a.title,
          task_type: a.task_type,
          share_slug: a.share_slug,
          time_limit_minutes: a.time_limit_minutes,
          status,
          overall_band: sub?.overall_band ?? null,
          public_report_slug:
            sub?.status === "TEACHER_APPROVED" ? sub.public_report_slug : null,
        };
      });

      submissions = (studentSubs ?? [])
        .filter((s) => s.status !== "STARTED")
        .map((s) => ({
          id: s.id,
          assignment_title:
            titleByAssignment.get(s.assignment_id) || "Bài thi IELTS Writing",
          word_count: s.word_count,
          overall_band:
            s.status === "TEACHER_APPROVED" && s.overall_band != null
              ? Number(s.overall_band)
              : null,
          status: s.status,
          public_report_slug: s.public_report_slug,
          created_at: s.created_at,
        }));

      if (!classQuizzesRes.error) {
        const latestAttemptByQuiz = new Map<
          string,
          { correct_count: number; total_questions: number; band_score: number }
        >();
        if (!studentAttemptsRes.error) {
          for (const att of studentAttemptsRes.data ?? []) {
            if (!latestAttemptByQuiz.has(att.quiz_id)) {
              latestAttemptByQuiz.set(att.quiz_id, {
                correct_count: Number(att.correct_count ?? 0),
                total_questions: Number(att.total_questions ?? 1),
                band_score: Number(att.band_score ?? 0),
              });
            }
          }
        }

        skillQuizzes = (classQuizzesRes.data ?? []).map((q) => {
          const att = latestAttemptByQuiz.get(q.id);
          return {
            id: String(q.id),
            skill: q.skill === "LISTENING" ? "LISTENING" : "READING",
            title: String(q.title),
            share_slug: String(q.share_slug),
            time_limit_minutes: Number(q.time_limit_minutes ?? 20),
            latest_band: att ? att.band_score : null,
            latest_correct: att ? att.correct_count : null,
            latest_total: att ? att.total_questions : null,
          };
        });
      }

      if (!classSpeakingRes.error) {
        const latestSpByTask = new Map<
          string,
          { status: string; overall_band: number | null }
        >();
        if (!studentSpeakingSubsRes.error) {
          for (const sp of studentSpeakingSubsRes.data ?? []) {
            if (!latestSpByTask.has(sp.task_id)) {
              latestSpByTask.set(sp.task_id, {
                status: String(sp.status),
                overall_band:
                  sp.status === "TEACHER_APPROVED" && sp.overall_band != null
                    ? Number(sp.overall_band)
                    : null,
              });
            }
          }
        }

        speakingTasks = (classSpeakingRes.data ?? []).map((t) => {
          const sp = latestSpByTask.get(t.id);
          return {
            id: String(t.id),
            part: String(t.part || "PART_2"),
            title: String(t.title),
            share_slug: String(t.share_slug),
            max_record_seconds: Number(t.max_record_seconds ?? 120),
            status: sp
              ? sp.status === "TEACHER_APPROVED"
                ? "GRADED"
                : "SUBMITTED"
              : "NOT_SUBMITTED",
            overall_band: sp?.overall_band ?? null,
          };
        });
      }
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="student" />
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <StudentDashboardClient
          studentName={studentName}
          username={username}
          className={className}
          targetBand={targetBand}
          mustChangePassword={mustChangePassword}
          assignments={assignments}
          submissions={submissions}
          skillQuizzes={skillQuizzes}
          speakingTasks={speakingTasks}
        />
      </main>
    </div>
  );
}
