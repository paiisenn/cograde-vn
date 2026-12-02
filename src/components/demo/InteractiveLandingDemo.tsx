"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import {
  calculateIeltsOverallBand,
  GradingResultSchema,
  type GradingResult,
} from "@/lib/schemas/grading";
import { DEMO_PRESETS } from "@/lib/demo/presets";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { InlineEssayReader } from "@/components/editor/InlineEssayReader";
import { ZaloParentCard } from "@/components/report-card/ZaloParentCard";

const QUICK_BANDS = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0] as const;

export function InteractiveLandingDemo() {
  const initialPreset = DEMO_PRESETS[0]!;
  const [presetId, setPresetId] = useState(initialPreset.id);
  const [teacherBrandName, setTeacherBrandName] = useState("Lớp IELTS Cô Mai Anh");
  const [studentName, setStudentName] = useState(initialPreset.studentName);
  const [promptText, setPromptText] = useState(initialPreset.promptText);
  const [essayText, setEssayText] = useState(initialPreset.essayText);
  const [grading, setGrading] = useState<GradingResult>(
    initialPreset.fallbackGrading
  );
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"studio" | "zalo">("studio");
  const [isGrading, setIsGrading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  function selectPreset(id: string) {
    const found = DEMO_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(found.id);
    setStudentName(found.studentName);
    setPromptText(found.promptText);
    setEssayText(found.essayText);
    setGrading(found.fallbackGrading);
    setSelectedAnnId(null);
    setStatusNote(null);
  }

  function buildInstantFallback(text: string, base: GradingResult): GradingResult {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const matchedAnnotations = base.inlineAnnotations.filter((ann) =>
      text.includes(ann.exactQuote)
    );
    return {
      ...base,
      wordCount: words,
      inlineAnnotations: matchedAnnotations,
    };
  }

  async function handleRunDemoGrade() {
    if (essayText.trim().length < 50) {
      setStatusNote("Bài viết cần tối thiểu 50 ký tự để chấm thử.");
      return;
    }

    setIsGrading(true);
    setStatusNote(null);
    try {
      const res = await fetch("/api/demo/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskType: "TASK_2",
          promptText: promptText.trim(),
          essayText: essayText.trim(),
          teacherBrandName: teacherBrandName.trim() || "Lớp IELTS",
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as { ok: boolean; data?: unknown };
        const parsed = GradingResultSchema.safeParse(json.data);
        if (json.ok && parsed.success) {
          setGrading(parsed.data);
          setStatusNote("Đã chấm xong theo khung điểm IELTS IDP/BC.");
          return;
        }
      }

      // Zero-Friction Fallback when AI key or /api/demo/grade is not configured yet
      const currentPreset =
        DEMO_PRESETS.find((p) => p.id === presetId) ?? DEMO_PRESETS[0]!;
      setGrading(buildInstantFallback(essayText, currentPreset.fallbackGrading));
      setStatusNote(
        "Đang chạy chế độ trải nghiệm nhanh trên trình duyệt — bạn có thể duyệt lỗi và xuất ảnh Thẻ Zalo ngay."
      );
    } catch {
      const currentPreset =
        DEMO_PRESETS.find((p) => p.id === presetId) ?? DEMO_PRESETS[0]!;
      setGrading(buildInstantFallback(essayText, currentPreset.fallbackGrading));
      setStatusNote(
        "Đang chạy chế độ trải nghiệm nhanh trên trình duyệt — bạn có thể duyệt lỗi và xuất ảnh Thẻ Zalo ngay."
      );
    } finally {
      setIsGrading(false);
    }
  }

  function handleBandChange(key: "tr" | "cc" | "lr" | "gra", score: number) {
    setGrading((prev) => {
      const nextCriteria = {
        ...prev.criteria,
        [key]: { ...prev.criteria[key], band: score },
      };
      return {
        ...prev,
        overallBand: calculateIeltsOverallBand(
          nextCriteria.tr.band,
          nextCriteria.cc.band,
          nextCriteria.lr.band,
          nextCriteria.gra.band
        ),
        criteria: nextCriteria,
      };
    });
  }

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {DEMO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => selectPreset(preset.id)}
              className={cn(
                "cg-pressable min-h-[36px] rounded-md border px-3 text-xs font-semibold",
                presetId === preset.id
                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div
          role="tablist"
          aria-label="Chọn khung xem kết quả"
          className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "studio"}
            onClick={() => setViewMode("studio")}
            className={cn(
              "cg-pressable rounded-sm px-3 py-1.5 text-xs font-semibold",
              viewMode === "studio"
                ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                : "text-[var(--ink-secondary)]"
            )}
          >
            Bàn duyệt bài 30s
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "zalo"}
            onClick={() => setViewMode("zalo")}
            className={cn(
              "cg-pressable rounded-sm px-3 py-1.5 text-xs font-semibold",
              viewMode === "zalo"
                ? "bg-[var(--brand-accent)] text-[var(--brand-on-accent)]"
                : "text-[var(--ink-secondary)]"
            )}
          >
            Thẻ Báo Cáo Zalo 4:5
          </button>
        </div>
      </div>

      <div className="grid divide-y divide-[var(--border-hairline)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left: Teacher brand + Essay input (5 cols) */}
        <div className="space-y-4 p-5 sm:p-6 lg:col-span-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="demo-brand"
                className="block text-xs font-semibold text-[var(--ink-primary)]"
              >
                Tên lớp của thầy/cô
              </label>
              <input
                id="demo-brand"
                type="text"
                maxLength={60}
                value={teacherBrandName}
                onChange={(e) => setTeacherBrandName(e.target.value)}
                className="mt-1 block min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="demo-student"
                className="block text-xs font-semibold text-[var(--ink-primary)]"
              >
                Tên học sinh
              </label>
              <input
                id="demo-student"
                type="text"
                maxLength={80}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="mt-1 block min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="demo-prompt"
              className="block text-xs font-semibold text-[var(--ink-primary)]"
            >
              Đề bài IELTS Writing
            </label>
            <textarea
              id="demo-prompt"
              rows={2}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]"
            />
          </div>

          <div>
            <label
              htmlFor="demo-essay"
              className="block text-xs font-semibold text-[var(--ink-primary)]"
            >
              Bài viết của học sinh (có thể sửa hoặc dán bài khác)
            </label>
            <textarea
              id="demo-essay"
              rows={7}
              value={essayText}
              onChange={(e) => setEssayText(e.target.value)}
              className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm leading-relaxed text-[var(--ink-primary)]"
            />
          </div>

          <Button
            variant="emerald"
            disabled={isGrading}
            onClick={handleRunDemoGrade}
            className="w-full"
          >
            {isGrading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            Chấm thử và xuất Thẻ Zalo ngay
          </Button>

          {statusNote && (
            <p
              role="status"
              className="text-xs leading-relaxed text-[var(--ink-secondary)]"
            >
              {statusNote}
            </p>
          )}
        </div>

        {/* Right: Dual-View Interactive Output (7 cols) */}
        <div className="bg-[var(--bg-canvas)] p-5 sm:p-6 lg:col-span-7">
          {viewMode === "studio" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">Overall Band</p>
                  <p className="tabular-score text-2xl font-bold text-[var(--brand-accent)]">
                    {grading.overallBand.toFixed(1)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {(["tr", "cc", "lr", "gra"] as const).map((key) => (
                    <label key={key} className="flex flex-col text-xs">
                      <span className="font-semibold uppercase text-[var(--ink-muted)]">
                        {key}
                      </span>
                      <select
                        value={grading.criteria[key].band}
                        onChange={(e) =>
                          handleBandChange(key, Number(e.target.value))
                        }
                        className="tabular-score mt-1 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-xs font-bold text-[var(--ink-primary)]"
                      >
                        {QUICK_BANDS.map((b) => (
                          <option key={b} value={b}>
                            {b.toFixed(1)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>

              <InlineEssayReader
                essayText={essayText}
                annotations={grading.inlineAnnotations}
                selectedAnnotationId={selectedAnnId}
                onSelectAnnotation={setSelectedAnnId}
                onAcceptAnnotation={(id) =>
                  setGrading((prev) => ({
                    ...prev,
                    inlineAnnotations: prev.inlineAnnotations.map((a) =>
                      a.id === id ? { ...a, acceptedByTeacher: true } : a
                    ),
                  }))
                }
                onEditAnnotation={(id, suggestion, explanationVi) =>
                  setGrading((prev) => ({
                    ...prev,
                    inlineAnnotations: prev.inlineAnnotations.map((a) =>
                      a.id === id
                        ? { ...a, suggestion, explanationVi, acceptedByTeacher: true }
                        : a
                    ),
                  }))
                }
                onIgnoreAnnotation={(id) =>
                  setGrading((prev) => ({
                    ...prev,
                    inlineAnnotations: prev.inlineAnnotations.map((a) =>
                      a.id === id ? { ...a, acceptedByTeacher: false } : a
                    ),
                  }))
                }
              />
            </div>
          ) : (
            <ZaloParentCard
              studentName={studentName || "Học sinh"}
              teacherBrandName={teacherBrandName || "Lớp IELTS"}
              submittedDateVi={new Date().toLocaleDateString("vi-VN")}
              grading={grading}
            />
          )}
        </div>
      </div>
    </div>
  );
}
