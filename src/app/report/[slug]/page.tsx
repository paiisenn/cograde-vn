import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ZaloParentCard } from "@/components/report-card/ZaloParentCard";
import { ReadOnlyEssayHighlight } from "@/components/report-card/ReadOnlyEssayHighlight";
import { SAMPLE_STUDIO_SUBMISSION } from "@/lib/demo/sample-grading";
import {
  sanitizePublicReportData,
  type SanitizedPublicReport,
} from "@/lib/report/public-report";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config-check";

export const metadata: Metadata = {
  title: "Phiếu đánh giá IELTS Writing",
  description:
    "Phiếu đánh giá chi tiết bài viết IELTS Writing dành cho học sinh và phụ huynh.",
};

async function loadPublicReport(
  slug: string
): Promise<{ state: "ready"; report: SanitizedPublicReport } | { state: "pending" } | { state: "not_found" }> {
  const cleanSlug = slug.trim();
  if (!cleanSlug || !/^[a-zA-Z0-9_-]{2,64}$/.test(cleanSlug)) {
    return { state: "not_found" };
  }

  if (cleanSlug === "demo") {
    const sample = SAMPLE_STUDIO_SUBMISSION;
    const sanitized = sanitizePublicReportData(
      {
        status: "TEACHER_APPROVED",
        student_name_input: sample.studentName,
        essay_text: sample.essayText,
        teacher_final_json: sample.grading,
        submitted_at: "2026-12-01T10:00:00.000Z",
      },
      {
        display_name: sample.teacherBrandName,
        brand_color: sample.brandColor,
      },
      {
        title: "Bài luyện IELTS Writing Task 2 — Giao thông đô thị",
        prompt_text: sample.promptText,
        task_type: sample.grading.taskType,
      }
    );

    return sanitized ? { state: "ready", report: sanitized } : { state: "not_found" };
  }

  if (!isSupabaseAdminConfigured()) {
    return { state: "not_found" };
  }

  // Perf Layer P4: Lazy import admin client only when querying real DB reports
  const { createAdminSupabaseClient } = await import("@/lib/supabase/admin");
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { state: "not_found" };
  }

  const { data: sub } = await admin
    .from("submissions")
    .select(
      "status, student_name_input, essay_text, teacher_final_json, submitted_at, created_at, assignments(title, prompt_text, task_type), teachers(display_name, brand_logo_url, brand_color)"
    )
    .eq("public_report_slug", cleanSlug)
    .maybeSingle();

  if (!sub) {
    return { state: "not_found" };
  }

  if (sub.status !== "TEACHER_APPROVED") {
    return { state: "pending" };
  }

  const assignmentRel = Array.isArray(sub.assignments)
    ? sub.assignments[0]
    : sub.assignments;
  const teacherRel = Array.isArray(sub.teachers)
    ? sub.teachers[0]
    : sub.teachers;

  const sanitized = sanitizePublicReportData(sub, teacherRel, assignmentRel);
  if (!sanitized) {
    return { state: "pending" };
  }

  return { state: "ready", report: sanitized };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await loadPublicReport(slug);

  if (result.state !== "ready") {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
        <SiteHeader role="parent" />
        <main
          id="main-content"
          className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6"
        >
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8">
            <h1 className="text-xl font-bold text-[var(--ink-primary)]">
              {result.state === "pending"
                ? "Bài viết đang được giáo viên chấm và duyệt kết quả"
                : "Không tìm thấy phiếu đánh giá"}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {result.state === "pending"
                ? "Khi giáo viên hoàn tất duyệt điểm và nhận xét, phiếu báo cáo chi tiết sẽ tự động hiển thị tại đường dẫn này."
                : "Đường dẫn báo cáo không tồn tại hoặc chưa được giáo viên phát hành."}
            </p>
          </div>
        </main>
      </div>
    );
  }

  const { report } = result;
  const { grading } = report;

  const criteriaItems = [
    {
      code: grading.taskType === "TASK_1" ? "TA" : "TR",
      name:
        grading.taskType === "TASK_1" ? "Task Achievement" : "Task Response",
      detail: grading.criteria.tr,
    },
    { code: "CC", name: "Coherence & Cohesion", detail: grading.criteria.cc },
    { code: "LR", name: "Lexical Resource", detail: grading.criteria.lr },
    {
      code: "GRA",
      name: "Grammatical Range & Accuracy",
      detail: grading.criteria.gra,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="parent" />

      {/* White-Label Class Sub-Bar */}
      <div
        style={{ backgroundColor: report.brandColor }}
        className="text-white"
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-6 lg:px-8">
          <p className="text-sm font-bold">{report.teacherBrandName}</p>
          <p className="tabular-score text-xs opacity-85">
            Ngày đánh giá: {report.submittedDateVi}
          </p>
        </div>
      </div>

      <main
        id="main-content"
        className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        {/* 1. Zalo Parent Card (Exportable 1080x1350 PNG) */}
        <section aria-labelledby="zalo-card-heading">
          <div className="mb-4">
            <h1
              id="zalo-card-heading"
              className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
            >
              Phiếu đánh giá bài viết của {report.studentName}
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              {report.assignmentTitle}
            </p>
          </div>

          <ZaloParentCard
            studentName={report.studentName}
            teacherBrandName={report.teacherBrandName}
            brandColor={report.brandColor}
            brandLogoUrl={report.brandLogoUrl}
            submittedDateVi={report.submittedDateVi}
            grading={grading}
          />
        </section>

        {/* 2. Safe Read-Only Inline Essay Review */}
        <section
          aria-labelledby="inline-review-heading"
          className="border-t border-[var(--border-hairline)] pt-8"
        >
          <h2
            id="inline-review-heading"
            className="text-xl font-bold text-[var(--ink-primary)]"
          >
            Chi tiết bài chữa từng câu
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Bấm vào từng cụm từ được gạch chân để xem gợi ý chỉnh sửa và giải
            thích từ giáo viên.
          </p>

          {report.promptText && (
            <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">
                Đề bài
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {report.promptText}
              </p>
            </div>
          )}

          <div className="mt-4">
            <ReadOnlyEssayHighlight
              essayText={report.essayText}
              annotations={grading.inlineAnnotations}
            />
          </div>
        </section>

        {/* 3. 4-Criterion Breakdown */}
        <section
          aria-labelledby="criteria-heading"
          className="border-t border-[var(--border-hairline)] pt-8"
        >
          <h2
            id="criteria-heading"
            className="text-xl font-bold text-[var(--ink-primary)]"
          >
            Nhận xét theo 4 tiêu chí chấm thi IELTS
          </h2>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {criteriaItems.map((item) => (
              <div
                key={item.code}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                    {item.code} — {item.name}
                  </h3>
                  <span className="tabular-score rounded-sm bg-[var(--bg-subtle)] px-2.5 py-1 text-sm font-bold text-[var(--ink-primary)]">
                    {item.detail.band.toFixed(1)}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.detail.summaryVi}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Upgraded Band +1.0 Sample & Top 5 Vocab */}
        <section
          aria-labelledby="rewrite-heading"
          className="border-t border-[var(--border-hairline)] pt-8"
        >
          <h2
            id="rewrite-heading"
            className="text-xl font-bold text-[var(--ink-primary)]"
          >
            Bài mẫu nâng +1.0 Band và từ vựng cần ôn
          </h2>

          <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <p className="essay-canvas whitespace-pre-wrap">
              {grading.upgradedEssay}
            </p>
          </div>

          {grading.topVocabToLearn.length > 0 && (
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {grading.topVocabToLearn.map((vocab) => (
                <li
                  key={vocab.term}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                >
                  <p className="text-sm font-bold text-[var(--ink-primary)]">
                    {vocab.term}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[var(--brand-accent-ink)]">
                    {vocab.meaningVi}
                  </p>
                  <p className="mt-1.5 text-xs italic leading-relaxed text-[var(--ink-secondary)]">
                    {vocab.exampleInContext}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
