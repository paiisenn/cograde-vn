"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  RotateCcw,
  Save,
} from "lucide-react";
import {
  calculateIeltsOverallBand,
  type GradingResult,
  type ParentReportCard,
} from "@/lib/schemas/grading";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InlineEssayReader } from "@/components/editor/InlineEssayReader";
import { ANNOTATION_META } from "@/components/editor/AnnotationPopover";
import { ParentCardPreviewPanel } from "@/components/editor/ParentCardPreviewPanel";

const BAND_STEPS = [4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0] as const;

type StudioTab = "rubric" | "rewrite" | "zalo";
type CriterionKey = "tr" | "cc" | "lr" | "gra";

interface TeacherStudioProps {
  submissionId: string;
  studentName: string;
  classNameLabel: string;
  teacherBrandName: string;
  brandColor: string;
  submittedDateVi: string;
  promptText: string;
  essayText: string;
  initialGrading: GradingResult;
  onSave?: (finalGrading: GradingResult) => Promise<{ ok: boolean; messageVi?: string }>;
}

export function TeacherStudio({
  submissionId,
  studentName,
  classNameLabel,
  teacherBrandName,
  brandColor,
  submittedDateVi,
  promptText,
  essayText,
  initialGrading,
  onSave,
}: TeacherStudioProps) {
  const [grading, setGrading] = useState<GradingResult>(initialGrading);
  const [activeTab, setActiveTab] = useState<StudioTab>("rubric");
  const [mobilePane, setMobilePane] = useState<"essay" | "controls">("essay");
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(
    null
  );
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [approvedReportSlug, setApprovedReportSlug] = useState<string | null>(
    null
  );
  const [copiedReportLink, setCopiedReportLink] = useState(false);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  const activeAnnotations = grading.inlineAnnotations.filter(
    (ann) => ann.acceptedByTeacher !== false
  );
  const ignoredCount = grading.inlineAnnotations.length - activeAnnotations.length;

  function handleCriterionBandChange(key: CriterionKey, newBand: number) {
    setGrading((prev) => {
      const updatedCriteria = {
        ...prev.criteria,
        [key]: { ...prev.criteria[key], band: newBand },
      };
      const recalculatedOverall = calculateIeltsOverallBand(
        updatedCriteria.tr.band,
        updatedCriteria.cc.band,
        updatedCriteria.lr.band,
        updatedCriteria.gra.band
      );
      return {
        ...prev,
        overallBand: recalculatedOverall,
        criteria: updatedCriteria,
      };
    });
    setIsDirty(true);
    setSaveNotice(null);
  }

  function handleAcceptAnnotation(id: string) {
    setGrading((prev) => ({
      ...prev,
      inlineAnnotations: prev.inlineAnnotations.map((ann) =>
        ann.id === id ? { ...ann, acceptedByTeacher: true } : ann
      ),
    }));
    setIsDirty(true);
  }

  function handleEditAnnotation(
    id: string,
    suggestion: string,
    explanationVi: string
  ) {
    setGrading((prev) => ({
      ...prev,
      inlineAnnotations: prev.inlineAnnotations.map((ann) =>
        ann.id === id
          ? { ...ann, suggestion, explanationVi, acceptedByTeacher: true }
          : ann
      ),
    }));
    setIsDirty(true);
  }

  function handleIgnoreAnnotation(id: string) {
    setGrading((prev) => ({
      ...prev,
      inlineAnnotations: prev.inlineAnnotations.map((ann) =>
        ann.id === id ? { ...ann, acceptedByTeacher: false } : ann
      ),
    }));
    setSelectedAnnotationId(null);
    setIsDirty(true);
  }

  function handleRestoreIgnored() {
    setGrading((prev) => ({
      ...prev,
      inlineAnnotations: prev.inlineAnnotations.map((ann) => ({
        ...ann,
        acceptedByTeacher: true,
      })),
    }));
    setIsDirty(true);
  }

  function handleChangeParentReport(updated: ParentReportCard) {
    setGrading((prev) => ({
      ...prev,
      parentReportCard: updated,
    }));
    setIsDirty(true);
    setSaveNotice(null);
  }

  async function handleSave() {
    setIsSaving(true);
    setSaveNotice(null);
    try {
      if (onSave) {
        const res = await onSave(grading);
        if (res.ok) {
          setIsDirty(false);
          setSaveNotice(
            res.messageVi || "Đã lưu bài chấm và cập nhật bảng điểm học sinh."
          );
        } else {
          setSaveNotice(
            res.messageVi || "Không thể lưu bài chấm. Vui lòng thử lại."
          );
        }
        return;
      }

      const response = await fetch(
        `/api/submissions/${encodeURIComponent(submissionId)}/approve`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ teacherFinalJson: grading }),
        }
      );

      const payload = (await response.json()) as {
        ok: boolean;
        data?: { overallBand: number; publicReportSlug: string };
        error?: { messageVi?: string };
      };

      if (!response.ok || !payload.ok || !payload.data) {
        setSaveNotice(
          payload.error?.messageVi ||
            "Không thể lưu bài chấm. Vui lòng kiểm tra phiên đăng nhập."
        );
        return;
      }

      setGrading((prev) => ({
        ...prev,
        overallBand: payload.data!.overallBand,
      }));
      setIsDirty(false);
      setApprovedReportSlug(payload.data.publicReportSlug);
      setSaveNotice(
        "Đã duyệt và lưu bài chấm thành công. Link phiếu báo cáo phụ huynh đã mở khóa."
      );
    } catch {
      setSaveNotice("Kết nối gián đoạn khi lưu bài chấm. Vui lòng thử lại.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCopyReportLink() {
    if (!approvedReportSlug) return;
    try {
      const fullUrl = `${window.location.origin}/report/${approvedReportSlug}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedReportLink(true);
      setTimeout(() => setCopiedReportLink(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleCopyRewrite() {
    try {
      await navigator.clipboard.writeText(grading.upgradedEssay);
      setCopiedRewrite(true);
      setTimeout(() => setCopiedRewrite(false), 2000);
    } catch {
      // Fallback ignored if clipboard is blocked
    }
  }

  const criteriaRows: Array<{
    key: CriterionKey;
    shortLabel: string;
    fullLabel: string;
  }> = [
    {
      key: "tr",
      shortLabel: grading.taskType === "TASK_1" ? "TA" : "TR",
      fullLabel:
        grading.taskType === "TASK_1"
          ? "Task Achievement"
          : "Task Response",
    },
    { key: "cc", shortLabel: "CC", fullLabel: "Coherence & Cohesion" },
    { key: "lr", shortLabel: "LR", fullLabel: "Lexical Resource" },
    {
      key: "gra",
      shortLabel: "GRA",
      fullLabel: "Grammatical Range & Accuracy",
    },
  ];

  return (
    <div className="flex flex-col lg:h-[calc(100vh-64px)] lg:overflow-hidden">
      {/* Studio Sub-Header Bar */}
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-[var(--ink-primary)]">
              {studentName}
            </h1>
            <p className="tabular-score text-xs text-[var(--ink-muted)]">
              {classNameLabel} · {grading.taskType === "TASK_1" ? "Task 1" : "Task 2"} ({grading.wordCount} từ)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-baseline gap-2 rounded-md border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] px-3 py-1.5">
              <span className="text-xs font-medium text-[var(--brand-accent-ink)]">
                Overall
              </span>
              <span className="tabular-score text-lg font-bold text-[var(--brand-accent-ink)]">
                {grading.overallBand.toFixed(1)}
              </span>
            </div>

            {isDirty && (
              <span className="text-xs font-medium text-[var(--hl-vocab-ink)]">
                Có thay đổi chưa lưu
              </span>
            )}

            <Button onClick={handleSave} disabled={isSaving} size="sm">
              <Save className="h-4 w-4" aria-hidden="true" />
              {isSaving ? "Đang lưu..." : "Lưu bài chấm"}
            </Button>
          </div>
        </div>

        {saveNotice && (
          <div
            role="status"
            className="border-t border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] px-4 py-2.5 text-xs font-medium text-[var(--brand-accent-ink)]"
          >
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-0 sm:px-2 lg:px-4">
              <span>{saveNotice}</span>
              {approvedReportSlug && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyReportLink}
                    className="cg-pressable inline-flex items-center gap-1 rounded-sm border border-[var(--brand-accent-border)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-accent-ink)]"
                  >
                    {copiedReportLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Đã copy link
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy link gửi phụ huynh
                      </>
                    )}
                  </button>
                  <Link
                    href={`/report/${approvedReportSlug}`}
                    className="cg-pressable inline-flex items-center gap-1 rounded-sm bg-[var(--brand-accent)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-on-accent)]"
                  >
                    Mở phiếu báo cáo
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Pane Switcher (< 1024px) */}
      <div className="sticky top-14 z-30 grid grid-cols-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 md:top-16 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane("essay")}
          className={cn(
            "min-h-[40px] rounded-md text-xs font-semibold transition-colors",
            mobilePane === "essay"
              ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
              : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          )}
        >
          Bài viết ({activeAnnotations.length} chú thích)
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("controls")}
          className={cn(
            "min-h-[40px] rounded-md text-xs font-semibold transition-colors",
            mobilePane === "controls"
              ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
              : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          )}
        >
          Chấm điểm &amp; Thẻ Zalo
        </button>
      </div>

      {/* Split-Screen 60% Essay Canvas / 40% 3-Tab Control Panel */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 lg:min-h-0 lg:grid-cols-12">
        {/* Left Column (60% -> 7/12): Prompt + Inline Essay Reader */}
        <section
          aria-label="Bài viết học sinh và chú thích lỗi"
          className={cn(
            "space-y-4 overflow-y-auto border-b border-[var(--border-hairline)] p-4 sm:p-6 lg:col-span-7 lg:block lg:border-b-0 lg:border-r lg:p-8",
            mobilePane === "essay" ? "block" : "hidden"
          )}
        >
          {/* Collapsible Exam Prompt */}
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <button
              type="button"
              onClick={() => setPromptExpanded((prev) => !prev)}
              aria-expanded={promptExpanded}
              className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--ink-primary)]"
            >
              <span>Đề bài chính thức</span>
              {promptExpanded ? (
                <ChevronUp className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
              )}
            </button>
            <p
              className={cn(
                "mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]",
                !promptExpanded && "line-clamp-2"
              )}
            >
              {promptText}
            </p>
          </div>

          {/* Highlight Color Legend + Restore button */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="grammar">Ngữ pháp</Badge>
              <Badge variant="vocab">Từ vựng</Badge>
              <Badge variant="coherence">Mạch văn</Badge>
              <Badge variant="praise">Điểm sáng</Badge>
            </div>

            {ignoredCount > 0 && (
              <button
                type="button"
                onClick={handleRestoreIgnored}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] underline underline-offset-4 hover:text-[var(--ink-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Khôi phục {ignoredCount} chú thích đã ẩn
              </button>
            )}
          </div>

          <InlineEssayReader
            essayText={essayText}
            annotations={grading.inlineAnnotations}
            selectedAnnotationId={selectedAnnotationId}
            onSelectAnnotation={setSelectedAnnotationId}
            onAcceptAnnotation={handleAcceptAnnotation}
            onEditAnnotation={handleEditAnnotation}
            onIgnoreAnnotation={handleIgnoreAnnotation}
          />
        </section>

        {/* Right Column (40% -> 5/12): 3-Tab Teacher Controls */}
        <aside
          aria-label="Bảng điều khiển chấm điểm"
          className={cn(
            "flex-col bg-[var(--bg-canvas)] lg:col-span-5 lg:flex lg:min-h-0",
            mobilePane === "controls" ? "flex" : "hidden"
          )}
        >
          <div
            role="tablist"
            aria-label="Chức năng duyệt bài"
            className="grid grid-cols-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 pt-2"
          >
            {[
              { id: "rubric" as const, label: "Điểm 4 tiêu chí" },
              { id: "rewrite" as const, label: "Bài mẫu +1.0" },
              { id: "zalo" as const, label: "Thẻ Zalo 4:5" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "min-h-[44px] border-b-2 px-2 text-xs font-semibold transition-colors duration-150 sm:text-sm",
                  activeTab === tab.id
                    ? "border-[var(--brand-primary)] text-[var(--ink-primary)]"
                    : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {activeTab === "rubric" && (
              <div className="space-y-6">
                {/* 4 Criteria Band Selectors */}
                <div className="space-y-4">
                  {criteriaRows.map(({ key, shortLabel, fullLabel }) => {
                    const detail = grading.criteria[key];
                    return (
                      <div
                        key={key}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[var(--ink-primary)]">
                              {shortLabel} — {fullLabel}
                            </p>
                          </div>
                          <span className="tabular-score rounded-sm bg-[var(--bg-subtle)] px-2.5 py-1 text-sm font-bold text-[var(--ink-primary)]">
                            {detail.band.toFixed(1)}
                          </span>
                        </div>

                        <div
                          role="group"
                          aria-label={`Chọn điểm ${fullLabel}`}
                          className="mt-3 flex flex-wrap gap-1"
                        >
                          {BAND_STEPS.map((score) => (
                            <button
                              key={score}
                              type="button"
                              onClick={() =>
                                handleCriterionBandChange(key, score)
                              }
                              className={cn(
                                "cg-pressable tabular-score min-h-[32px] min-w-[36px] rounded-sm border px-1.5 text-xs font-semibold",
                                detail.band === score
                                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                              )}
                            >
                              {score.toFixed(1)}
                            </button>
                          ))}
                        </div>

                        <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {detail.summaryVi}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Bidirectional Annotation List */}
                <div>
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    Danh sách chú thích đang giữ ({activeAnnotations.length})
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {activeAnnotations.map((ann) => {
                      const meta = ANNOTATION_META[ann.type];
                      const isSelected = selectedAnnotationId === ann.id;
                      return (
                        <button
                          key={ann.id}
                          type="button"
                          onClick={() => setSelectedAnnotationId(ann.id)}
                          className={cn(
                            "cg-pressable block w-full rounded-md border p-3 text-left",
                            isSelected
                              ? "border-[var(--brand-primary)] bg-[var(--bg-surface)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant={meta.badgeVariant}>
                              {meta.labelVi}
                            </Badge>
                          </div>
                          <p className="mt-2 text-xs font-semibold text-[var(--ink-primary)]">
                            {ann.exactQuote}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                            {ann.explanationVi}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "rewrite" && (
              <div className="space-y-6">
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                      Bài mẫu nâng +1.0 Band (giữ nguyên ý học sinh)
                    </h2>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCopyRewrite}
                    >
                      {copiedRewrite ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                          Đã sao chép
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Sao chép
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="essay-canvas mt-4 whitespace-pre-wrap text-[15px] leading-[1.85]">
                    {grading.upgradedEssay}
                  </p>
                </div>

                <div>
                  <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                    Top {grading.topVocabToLearn.length} từ vựng học thuật cần ôn
                  </h2>
                  <ul className="mt-3 space-y-2.5">
                    {grading.topVocabToLearn.map((vocab) => (
                      <li
                        key={vocab.term}
                        className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-[var(--ink-primary)]">
                            {vocab.term}
                          </span>
                          <span className="text-xs font-medium text-[var(--brand-accent-ink)]">
                            {vocab.meaningVi}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs italic leading-relaxed text-[var(--ink-secondary)]">
                          {vocab.exampleInContext}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "zalo" && (
              <ParentCardPreviewPanel
                studentName={studentName}
                teacherBrandName={teacherBrandName}
                brandColor={brandColor}
                submittedDateVi={submittedDateVi}
                grading={grading}
                onChangeParentReport={handleChangeParentReport}
                onSaveApproval={handleSave}
                isSaving={isSaving}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
