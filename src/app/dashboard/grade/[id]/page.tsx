import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { TeacherStudio } from "@/components/editor/TeacherStudio";
import { SAMPLE_STUDIO_SUBMISSION } from "@/lib/demo/sample-grading";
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

  let studioData = SAMPLE_STUDIO_SUBMISSION;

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
        const parsed = GradingResultSchema.safeParse(rawJson);
        const grading: GradingResult = parsed.success
          ? parsed.data
          : SAMPLE_STUDIO_SUBMISSION.grading;

        const assignmentRel = Array.isArray(sub.assignments)
          ? sub.assignments[0]
          : sub.assignments;
        const classRel = Array.isArray(sub.classes)
          ? sub.classes[0]
          : sub.classes;
        const teacherRel = Array.isArray(sub.teachers)
          ? sub.teachers[0]
          : sub.teachers;

        studioData = {
          id: sub.id,
          studentName: sub.student_name_input || "Học sinh",
          className: classRel?.name || "Lớp IELTS",
          teacherBrandName: teacherRel?.display_name || "Lớp IELTS",
          brandColor: teacherRel?.brand_color || "#0F172A",
          submittedDateVi: new Date(sub.created_at).toLocaleDateString("vi-VN"),
          promptText:
            assignmentRel?.prompt_text || SAMPLE_STUDIO_SUBMISSION.promptText,
          essayText: sub.essay_text || SAMPLE_STUDIO_SUBMISSION.essayText,
          grading,
        };
      }
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />
      <main id="main-content">
        <TeacherStudio
          submissionId={studioData.id}
          studentName={studioData.studentName}
          classNameLabel={studioData.className}
          teacherBrandName={studioData.teacherBrandName}
          brandColor={studioData.brandColor}
          submittedDateVi={studioData.submittedDateVi}
          promptText={studioData.promptText}
          essayText={studioData.essayText}
          initialGrading={studioData.grading}
        />
      </main>
    </div>
  );
}
