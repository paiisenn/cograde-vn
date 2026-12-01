"use client";

import type { GradingResult, ParentReportCard } from "@/lib/schemas/grading";
import { Button } from "@/components/ui/button";
import { ZaloParentCard } from "@/components/report-card/ZaloParentCard";

interface ParentCardPreviewPanelProps {
  studentName: string;
  teacherBrandName: string;
  brandColor: string;
  brandLogoUrl?: string | null;
  submittedDateVi: string;
  grading: GradingResult;
  onChangeParentReport: (updated: ParentReportCard) => void;
  onSaveApproval: () => void;
  isSaving: boolean;
}

export function ParentCardPreviewPanel({
  studentName,
  teacherBrandName,
  brandColor,
  brandLogoUrl,
  submittedDateVi,
  grading,
  onChangeParentReport,
  onSaveApproval,
  isSaving,
}: ParentCardPreviewPanelProps) {
  const { parentReportCard } = grading;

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

      {/* Real White-Label 4:5 ZaloParentCard with PNG 1080x1350 Copy & Download */}
      <ZaloParentCard
        studentName={studentName}
        teacherBrandName={teacherBrandName}
        brandColor={brandColor}
        brandLogoUrl={brandLogoUrl}
        submittedDateVi={submittedDateVi}
        grading={grading}
        compactPreview
      />

      <Button
        variant="default"
        disabled={isSaving}
        onClick={onSaveApproval}
        className="w-full"
      >
        {isSaving
          ? "Đang lưu bài chấm..."
          : "Lưu nhận xét và duyệt xuất link báo cáo"}
      </Button>
    </div>
  );
}
