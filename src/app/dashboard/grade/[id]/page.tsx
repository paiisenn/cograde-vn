import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { TeacherStudio } from "@/components/editor/TeacherStudio";
import { PendingAiGradePanel } from "@/components/editor/PendingAiGradePanel";
import { isAiConfigured } from "@/lib/ai/pipeline";
import { GradingResultSchema, type GradingResult } from "@/lib/schemas/grading";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function GradeSubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (id === "preview") {
    redirect("/dashboard/grade/preview");
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    redirect(`/login?redirect=/dashboard/grade/${encodeURIComponent(id)}`);
  }
  if (role === "student") {
    redirect("/student/dashboard");
  }

  let foundSubmission: {
    id: string;
    studentName: string;
    className: string;
    teacherBrandName: string;
    brandColor: string;
    submittedDateVi: string;
    taskType: "TASK_1" | "TASK_2";
    promptText: string;
    essayText: string;
    grading: GradingResult | null;
  } | null = null;

  if (UUID_REGEX.test(id)) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data: sub } = await supabase
        .from("submissions")
        .select(
          "id, student_name_input, essay_text, ai_draft_json, teacher_final_json, created_at, assignments(prompt_text, task_type), classes(name), teachers(display_name, brand_color)"
        )
        .eq("id", id)
        .eq("teacher_id", user.id)
        .maybeSingle();

      if (sub) {
        const rawJson = sub.teacher_final_json ?? sub.ai_draft_json;
        const parsed = rawJson ? GradingResultSchema.safeParse(rawJson) : null;

        const assignmentRel = Array.isArray(sub.assignments)
          ? sub.assignments[0]
          : sub.assignments;
        const classRel = Array.isArray(sub.classes)
          ? sub.classes[0]
          : sub.classes;
        const teacherRel = Array.isArray(sub.teachers)
          ? sub.teachers[0]
          : sub.teachers;

        foundSubmission = {
          id: sub.id,
          studentName: sub.student_name_input || "Học sinh",
          className: classRel?.name || "Lớp IELTS",
          teacherBrandName: teacherRel?.display_name || "Lớp IELTS",
          brandColor: teacherRel?.brand_color || "#0F172A",
          submittedDateVi: new Date(sub.created_at).toLocaleDateString("vi-VN"),
          taskType: assignmentRel?.task_type === "TASK_1" ? "TASK_1" : "TASK_2",
          promptText: assignmentRel?.prompt_text || "IELTS Writing Essay",
          essayText: sub.essay_text || "",
          grading: parsed?.success ? parsed.data : null,
        };
      }
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />
      <main id="main-content">
        {!foundSubmission ? (
          <div className="mx-auto max-w-lg px-4 py-16 text-center">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8">
              <h1 className="text-lg font-bold text-[var(--ink-primary)]">
                Không tìm thấy bài nộp
              </h1>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Bài viết này không tồn tại hoặc không thuộc lớp do bạn phụ trách.
              </p>
              <Link
                href="/dashboard"
                className="cg-pressable mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Quay lại Tổng quan
              </Link>
            </div>
          </div>
        ) : !foundSubmission.grading ? (
          <PendingAiGradePanel
            submissionId={foundSubmission.id}
            studentName={foundSubmission.studentName}
            classNameLabel={foundSubmission.className}
            submittedDateVi={foundSubmission.submittedDateVi}
            taskType={foundSubmission.taskType}
            promptText={foundSubmission.promptText}
            essayText={foundSubmission.essayText}
            aiConfigured={isAiConfigured()}
          />
        ) : (
          <TeacherStudio
            submissionId={foundSubmission.id}
            studentName={foundSubmission.studentName}
            classNameLabel={foundSubmission.className}
            teacherBrandName={foundSubmission.teacherBrandName}
            brandColor={foundSubmission.brandColor}
            submittedDateVi={foundSubmission.submittedDateVi}
            promptText={foundSubmission.promptText}
            essayText={foundSubmission.essayText}
            initialGrading={foundSubmission.grading}
          />
        )}
      </main>
    </div>
  );
}
