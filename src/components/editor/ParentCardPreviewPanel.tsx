"use client";

import type { GradingResult, ParentReportCard } from "@/lib/schemas/grading";
import { Button } from "@/components/ui/button";

interface ParentCardPreviewPanelProps {
  studentName: string;
  teacherBrandName: string;
  brandColor: string;
  submittedDateVi: string;
  grading: GradingResult;
  onChangeParentReport: (updated: ParentReportCard) => void;
  onSaveApproval: () => void;
  isSaving: boolean;
}

function sanitizeHexColor(color: string): string {
  return /^#[0-9A-Fa-f]{6}$/.test(color) ? color : "#0F172A";
}

export function ParentCardPreviewPanel({
  studentName,
  teacherBrandName,
  brandColor,
  submittedDateVi,
  grading,
  onChangeParentReport,
  onSaveApproval,
  isSaving,
}: ParentCardPreviewPanelProps) {
  const safeBrandColor = sanitizeHexColor(brandColor);
  const { parentReportCard, criteria, overallBand, wordCount, taskType } =
    grading;

  function updateField(field: keyof ParentReportCard, value: string) {
    onChangeParentReport({
      ...parentReportCard,
      [field]: value,
    });
  }

  return (
    <div className="space-y-5">
      {/* Editable Vietnamese Parent Notes */}
      <div className="space-y-3.5">
        <div>
          <label
            htmlFor="parent-attitude"
            className="block text-xs font-semibold text-[var(--ink-primary)]"
          >
            Thái độ và chuyên cần
          </label>
          <textarea
            id="parent-attitude"
            rows={2}
            value={parentReportCard.studentAttitudeVi}
            onChange={(e) => updateField("studentAttitudeVi", e.target.value)}
            className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs leading-relaxed text-[var(--ink-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="parent-strength"
            className="block text-xs font-semibold text-[var(--ink-primary)]"
          >
            Điểm sáng hôm nay
          </label>
          <textarea
            id="parent-strength"
            rows={2}
            value={parentReportCard.keyStrengthVi}
            onChange={(e) => updateField("keyStrengthVi", e.target.value)}
            className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs leading-relaxed text-[var(--ink-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="parent-focus"
            className="block text-xs font-semibold text-[var(--ink-primary)]"
          >
            Mục tiêu tuần tới
          </label>
          <textarea
            id="parent-focus"
            rows={2}
            value={parentReportCard.nextWeekFocusVi}
            onChange={(e) => updateField("nextWeekFocusVi", e.target.value)}
            className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs leading-relaxed text-[var(--ink-primary)]"
          />
        </div>
      </div>

      {/* Live 4:5 White-Label Zalo Parent Card Preview (Zero "AI/Bot" words) */}
      <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div
          style={{ backgroundColor: safeBrandColor }}
          className="flex items-center justify-between gap-3 px-4 py-3.5 text-white"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{teacherBrandName}</p>
            <p className="text-[11px] opacity-80">Phiếu đánh giá Writing</p>
          </div>
          <span className="tabular-score shrink-0 text-xs opacity-90">
            {submittedDateVi}
          </span>
        </div>

        <div className="space-y-3.5 p-4">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
            <div className="min-w-0">
              <p className="line-clamp-2 break-words text-sm font-bold leading-snug text-[var(--ink-primary)]">
                {studentName}
              </p>
              <p className="tabular-score mt-1 text-xs text-[var(--ink-muted)]">
                {taskType === "TASK_1" ? "Task 1" : "Task 2"} ({wordCount} từ)
              </p>
            </div>
            <div className="shrink-0 rounded-md bg-[var(--brand-accent-soft)] px-3 py-1.5 text-center">
              <p className="text-[10px] font-semibold text-[var(--brand-accent-ink)]">
                Overall
              </p>
              <p className="tabular-score text-xl font-bold leading-tight text-[var(--brand-accent-ink)]">
                {overallBand.toFixed(1)}
              </p>
            </div>
          </div>

          <div className="tabular-score grid grid-cols-4 gap-2 text-center">
            {[
              { label: taskType === "TASK_1" ? "TA" : "TR", score: criteria.tr.band },
              { label: "CC", score: criteria.cc.band },
              { label: "LR", score: criteria.lr.band },
              { label: "GRA", score: criteria.gra.band },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5"
              >
                <p className="text-[10px] font-medium text-[var(--ink-muted)]">
                  {item.label}
                </p>
                <p className="text-sm font-bold text-[var(--ink-primary)]">
                  {item.score.toFixed(1)}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 text-xs leading-relaxed">
            <div>
              <p className="font-semibold text-[var(--ink-primary)]">
                Thái độ và chuyên cần
              </p>
              <p className="text-[var(--ink-secondary)]">
                {parentReportCard.studentAttitudeVi}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[var(--ink-primary)]">
                Điểm sáng hôm nay
              </p>
              <p className="text-[var(--ink-secondary)]">
                {parentReportCard.keyStrengthVi}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[var(--ink-primary)]">
                Mục tiêu tuần tới
              </p>
              <p className="text-[var(--ink-secondary)]">
                {parentReportCard.nextWeekFocusVi}
              </p>
            </div>
          </div>

          <p className="border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
            Chi tiết từng lỗi ngữ pháp và bài mẫu nâng điểm đã được gửi qua link
            bài chữa riêng cho em học sinh.
          </p>
        </div>
      </div>

      <Button
        variant="emerald"
        disabled={isSaving}
        onClick={onSaveApproval}
        className="w-full"
      >
        {isSaving
          ? "Đang lưu bài chấm..."
          : "Lưu nhận xét và duyệt bài chấm"}
      </Button>
    </div>
  );
}
