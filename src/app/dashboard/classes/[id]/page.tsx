import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import {
  ClassDetailClient,
  type ClassDetailAssignment,
  type ClassDetailInfo,
  type ClassDetailSkillAttempt,
  type ClassDetailSkillQuiz,
  type ClassDetailSpeakingSubmission,
  type ClassDetailSpeakingTask,
  type ClassDetailStudent,
  type ClassDetailSubmission,
} from "@/components/classes/ClassDetailClient";
import { SpeakingEvaluationSchema } from "@/lib/speaking/speaking-schema";
import { isAiConfigured } from "@/lib/ai/pipeline";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function ClassDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ student?: string }>;
}) {
  const { id } = await params;
  const { student: initialStudentId } = await searchParams;

  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    redirect(`/login?redirect=/dashboard/classes/${encodeURIComponent(id)}`);
  }
  if (role === "student") {
    redirect("/student/dashboard");
  }

  let classInfo: ClassDetailInfo | null = null;
  let students: ClassDetailStudent[] = [];
  let assignments: ClassDetailAssignment[] = [];
  let submissions: ClassDetailSubmission[] = [];
  let skillQuizzes: ClassDetailSkillQuiz[] = [];
  let skillAttempts: ClassDetailSkillAttempt[] = [];
  let speakingTasks: ClassDetailSpeakingTask[] = [];
  let speakingSubmissions: ClassDetailSpeakingSubmission[] = [];

  if (UUID_REGEX.test(id)) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data: cls } = await supabase
        .from("classes")
        .select("id, name, class_code, target_band, description, is_archived, created_at")
        .eq("id", id)
        .eq("teacher_id", user.id)
        .maybeSingle();

      if (cls) {
        classInfo = {
          id: String(cls.id),
          name: String(cls.name),
          class_code: String(cls.class_code),
          target_band: cls.target_band != null ? Number(cls.target_band) : null,
          description: cls.description ? String(cls.description) : null,
          is_archived: Boolean(cls.is_archived),
          created_at: String(cls.created_at),
        };

        const [
          studentsRes,
          assignmentsRes,
          submissionsRes,
          quizzesRes,
          attemptsRes,
          speakingTasksRes,
          speakingSubsRes,
        ] = await Promise.all([
          supabase
            .from("students")
            .select(
              "id, username, full_name, parent_phone, target_band, must_change_password, created_at"
            )
            .eq("class_id", id)
            .eq("teacher_id", user.id)
            .order("full_name", { ascending: true }),
          supabase
            .from("assignments")
            .select(
              "id, title, task_type, prompt_text, time_limit_minutes, share_slug, is_active, created_at"
            )
            .eq("class_id", id)
            .eq("teacher_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("submissions")
            .select(
              "id, assignment_id, student_id, student_name_input, essay_text, word_count, server_duration_seconds, paste_attempts_blocked, tab_switches_count, overall_band, status, public_report_slug, created_at"
            )
            .eq("class_id", id)
            .eq("teacher_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("skill_quizzes")
            .select(
              "id, skill, title, time_limit_minutes, share_slug, is_active, questions_json, created_at"
            )
            .eq("class_id", id)
            .eq("teacher_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("skill_attempts")
            .select(
              "id, quiz_id, student_id, student_name_input, correct_count, total_questions, band_score, created_at"
            )
            .eq("class_id", id)
            .eq("teacher_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("speaking_tasks")
            .select(
              "id, part, title, prompt_text, prep_seconds, max_record_seconds, share_slug, is_active, created_at"
            )
            .eq("class_id", id)
            .eq("teacher_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("speaking_submissions")
            .select(
              "id, task_id, student_id, student_name_input, transcript_text, duration_seconds, ai_draft_json, teacher_final_json, overall_band, status, created_at"
            )
            .eq("class_id", id)
            .eq("teacher_id", user.id)
            .order("created_at", { ascending: false }),
        ]);

        students = (studentsRes.data ?? []).map((s) => ({
          id: String(s.id),
          username: String(s.username),
          full_name: String(s.full_name),
          parent_phone: s.parent_phone ? String(s.parent_phone) : null,
          target_band: s.target_band != null ? Number(s.target_band) : null,
          must_change_password: Boolean(s.must_change_password),
          created_at: String(s.created_at),
        }));

        assignments = (assignmentsRes.data ?? []).map((a) => ({
          id: String(a.id),
          title: String(a.title),
          task_type: a.task_type === "TASK_1" ? "TASK_1" : "TASK_2",
          prompt_text: String(a.prompt_text ?? ""),
          time_limit_minutes: Number(a.time_limit_minutes ?? 40),
          share_slug: String(a.share_slug),
          is_active: Boolean(a.is_active),
          created_at: String(a.created_at),
        }));

        submissions = (submissionsRes.data ?? []).map((sub) => ({
          id: String(sub.id),
          assignment_id: String(sub.assignment_id),
          student_id: sub.student_id ? String(sub.student_id) : null,
          student_name_input: String(sub.student_name_input ?? ""),
          essay_text:
            sub.status === "SUBMITTED" ? String(sub.essay_text ?? "") : undefined,
          word_count: Number(sub.word_count ?? 0),
          server_duration_seconds:
            sub.server_duration_seconds != null
              ? Number(sub.server_duration_seconds)
              : null,
          paste_attempts_blocked: Number(sub.paste_attempts_blocked ?? 0),
          tab_switches_count: Number(sub.tab_switches_count ?? 0),
          overall_band:
            sub.overall_band != null ? Number(sub.overall_band) : null,
          status: (sub.status as ClassDetailSubmission["status"]) ?? "SUBMITTED",
          public_report_slug: String(sub.public_report_slug ?? ""),
          created_at: String(sub.created_at),
        }));

        if (!quizzesRes.error) {
          skillQuizzes = (quizzesRes.data ?? []).map((q) => ({
            id: String(q.id),
            skill: q.skill === "LISTENING" ? "LISTENING" : "READING",
            title: String(q.title),
            time_limit_minutes: Number(q.time_limit_minutes ?? 20),
            share_slug: String(q.share_slug),
            is_active: Boolean(q.is_active),
            question_count: Array.isArray(q.questions_json)
              ? q.questions_json.length
              : 0,
            created_at: String(q.created_at),
          }));
        }

        if (!attemptsRes.error) {
          skillAttempts = (attemptsRes.data ?? []).map((att) => ({
            id: String(att.id),
            quiz_id: String(att.quiz_id),
            student_id: att.student_id ? String(att.student_id) : null,
            student_name_input: String(att.student_name_input ?? "Học sinh"),
            correct_count: Number(att.correct_count ?? 0),
            total_questions: Number(att.total_questions ?? 1),
            band_score: Number(att.band_score ?? 0),
            created_at: String(att.created_at),
          }));
        }

        if (!speakingTasksRes.error) {
          speakingTasks = (speakingTasksRes.data ?? []).map((t) => ({
            id: String(t.id),
            part:
              t.part === "PART_1" || t.part === "PART_3" ? t.part : "PART_2",
            title: String(t.title),
            prompt_text: String(t.prompt_text ?? ""),
            prep_seconds: Number(t.prep_seconds ?? 60),
            max_record_seconds: Number(t.max_record_seconds ?? 120),
            share_slug: String(t.share_slug),
            is_active: Boolean(t.is_active),
            created_at: String(t.created_at),
          }));
        }

        if (!speakingSubsRes.error) {
          speakingSubmissions = (speakingSubsRes.data ?? []).map((sub) => {
            const rawEval = sub.teacher_final_json ?? sub.ai_draft_json;
            const parsedEval = rawEval
              ? SpeakingEvaluationSchema.safeParse(rawEval)
              : null;
            return {
              id: String(sub.id),
              task_id: String(sub.task_id),
              student_id: sub.student_id ? String(sub.student_id) : null,
              student_name_input: String(sub.student_name_input ?? "Học sinh"),
              transcript_text: String(sub.transcript_text ?? ""),
              duration_seconds: Number(sub.duration_seconds ?? 0),
              evaluation: parsedEval?.success ? parsedEval.data : null,
              overall_band:
                sub.overall_band != null ? Number(sub.overall_band) : null,
              status:
                sub.status === "TEACHER_APPROVED" || sub.status === "AI_GRADED"
                  ? sub.status
                  : "SUBMITTED",
              created_at: String(sub.created_at),
            };
          });
        }
      }
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        {!classInfo ? (
          <div className="mx-auto max-w-lg rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
            <h1 className="text-lg font-bold text-[var(--ink-primary)]">
              Không tìm thấy lớp học
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Lớp học này không tồn tại hoặc không thuộc tài khoản giáo viên hiện tại.
            </p>
            <Link
              href="/dashboard/classes"
              className="cg-pressable mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Quay lại danh sách lớp
            </Link>
          </div>
        ) : (
          <ClassDetailClient
            classInfo={classInfo}
            students={students}
            assignments={assignments}
            submissions={submissions}
            skillQuizzes={skillQuizzes}
            skillAttempts={skillAttempts}
            speakingTasks={speakingTasks}
            speakingSubmissions={speakingSubmissions}
            initialStudentId={initialStudentId}
            aiConfigured={isAiConfigured()}
          />
        )}
      </main>
    </div>
  );
}
