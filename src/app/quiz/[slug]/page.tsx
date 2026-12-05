import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SkillQuizRoom } from "@/components/skills/SkillQuizRoom";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import {
  QuizQuestionSchema,
  stripAnswersForStudent,
  type QuizQuestion,
  type SkillType,
} from "@/lib/skills/ielts-scoring";

export default async function SkillQuizPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const admin = createAdminSupabaseClient();
  let quizData: {
    slug: string;
    skill: SkillType;
    title: string;
    passageText: string;
    audioUrl: string | null;
    timeLimitMinutes: number;
    questions: ReturnType<typeof stripAnswersForStudent>;
  } | null = null;

  if (admin && slug) {
    const { data: quiz } = await admin
      .from("skill_quizzes")
      .select(
        "skill, title, passage_text, audio_url, questions_json, time_limit_minutes, share_slug, is_active"
      )
      .eq("share_slug", slug)
      .maybeSingle();

    if (quiz && quiz.is_active) {
      const parsedQuestions: QuizQuestion[] = [];
      if (Array.isArray(quiz.questions_json)) {
        for (const item of quiz.questions_json) {
          const res = QuizQuestionSchema.safeParse(item);
          if (res.success) parsedQuestions.push(res.data);
        }
      }

      quizData = {
        slug: String(quiz.share_slug),
        skill: quiz.skill === "LISTENING" ? "LISTENING" : "READING",
        title: String(quiz.title),
        passageText: String(quiz.passage_text ?? ""),
        audioUrl: quiz.audio_url ? String(quiz.audio_url) : null,
        timeLimitMinutes: Number(quiz.time_limit_minutes ?? 20),
        // Security Layer: strip correctAnswer & explanation before sending to browser
        questions: stripAnswersForStudent(parsedQuestions),
      };
    }
  }

  let initialStudentName = "";
  const { user } = await getAuthenticatedUser();
  if (user?.user_metadata?.full_name) {
    initialStudentName = String(user.user_metadata.full_name);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="student" />
      <main id="main-content">
        {!quizData ? (
          <div className="mx-auto max-w-lg px-4 py-16 text-center">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8">
              <h1 className="text-lg font-bold text-[var(--ink-primary)]">
                Không tìm thấy bài tập Reading / Listening
              </h1>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Đường dẫn không tồn tại hoặc giáo viên đã đóng bài tập này.
              </p>
              <Link
                href="/student/dashboard"
                className="cg-pressable mt-5 inline-flex min-h-[42px] items-center rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
              >
                Quay lại Cổng Học sinh
              </Link>
            </div>
          </div>
        ) : (
          <SkillQuizRoom
            slug={quizData.slug}
            skill={quizData.skill}
            title={quizData.title}
            passageText={quizData.passageText}
            audioUrl={quizData.audioUrl}
            timeLimitMinutes={quizData.timeLimitMinutes}
            questions={quizData.questions}
            initialStudentName={initialStudentName}
          />
        )}
      </main>
    </div>
  );
}
