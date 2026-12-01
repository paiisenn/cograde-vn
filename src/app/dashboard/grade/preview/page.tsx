import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { TeacherStudio } from "@/components/editor/TeacherStudio";
import { SAMPLE_STUDIO_SUBMISSION } from "@/lib/demo/sample-grading";

export const metadata: Metadata = {
  title: "Bàn duyệt bài 30 giây — CoGrade.vn",
  description:
    "Giao diện Split-Screen duyệt bài IELTS Writing 30 giây với highlight 4 màu an toàn và xem trước Thẻ Zalo 4:5.",
};

export default function GradePreviewPage() {
  const sample = SAMPLE_STUDIO_SUBMISSION;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />
      <main id="main-content">
        <TeacherStudio
          submissionId={sample.id}
          studentName={sample.studentName}
          classNameLabel={sample.className}
          teacherBrandName={sample.teacherBrandName}
          brandColor={sample.brandColor}
          submittedDateVi={sample.submittedDateVi}
          promptText={sample.promptText}
          essayText={sample.essayText}
          initialGrading={sample.grading}
        />
      </main>
    </div>
  );
}
