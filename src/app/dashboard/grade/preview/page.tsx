import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { TeacherStudio } from "@/components/editor/TeacherStudio";
import { SAMPLE_STUDIO_SUBMISSION } from "@/lib/demo/sample-grading";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Bàn duyệt bài 30 giây (Demo) — CoGrade.vn",
  description:
    "Giao diện Split-Screen duyệt bài IELTS Writing 30 giây với highlight 4 màu an toàn và xem trước Thẻ Zalo 4:5.",
};

export default async function GradePreviewPage() {
  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    redirect("/login?redirect=/dashboard/grade/preview");
  }
  if (role === "student") {
    redirect("/student/dashboard");
  }

  const sample = SAMPLE_STUDIO_SUBMISSION;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />
      <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-medium text-amber-950">
        <strong>CHẾ ĐỘ DEMO — BÀI VIẾT MẪU:</strong> Giao diện dùng thử bàn duyệt 30 giây (không ghi vào cơ sở dữ liệu). Để chấm &amp; duyệt bài thật của học sinh, hãy mở trực tiếp bài nộp trong <strong>Tổng quan</strong> hoặc <strong>Chi tiết lớp học</strong>.
      </div>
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
