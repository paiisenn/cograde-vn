"use client";

import { useState } from "react";
import { Check, Loader2, Mic, Save, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  calculateSpeakingOverallBand,
  type SpeakingEvaluation,
} from "@/lib/speaking/speaking-schema";

const BAND_STEPS = [4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0] as const;

interface SpeakingReviewModalProps {
  submissionId: string;
  studentName: string;
  taskTitle: string;
  initialEvaluation: SpeakingEvaluation;
  onClose: () => void;
  onApproved: (submissionId: string, overallBand: number, finalEval: SpeakingEvaluation) => void;
}

export function SpeakingReviewModal({
  submissionId,
  studentName,
  taskTitle,
  initialEvaluation,
  onClose,
  onApproved,
}: SpeakingReviewModalProps) {
  const [evalState, setEvalState] = useState<SpeakingEvaluation>(initialEvaluation);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  function updateCriterionBand(
    key: "fc" | "lr" | "gra" | "pr",
    band: number
  ) {
    setEvalState((prev) => {
      const nextCriteria = {
        ...prev.criteria,
        [key]: { ...prev.criteria[key], band },
      };
      return {
        ...prev,
        overallBand: calculateSpeakingOverallBand(
          nextCriteria.fc.band,
          nextCriteria.lr.band,
          nextCriteria.gra.band,
          nextCriteria.pr.band
        ),
        criteria: nextCriteria,
      };
    });
  }

  function updateCriterionComment(
    key: "fc" | "lr" | "gra" | "pr",
    commentVi: string
  ) {
    setEvalState((prev) => ({
      ...prev,
      criteria: {
        ...prev.criteria,
        [key]: { ...prev.criteria[key], commentVi },
      },
    }));
  }

  async function handleApprove() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/speaking/submissions/${encodeURIComponent(submissionId)}/approve`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ evaluation: evalState }),
        }
      );
      const json = (await res.json()) as {
        ok: boolean;
        data?: { overallBand: number; evaluation: SpeakingEvaluation };
        error?: { messageVi?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setError(json.error?.messageVi || "Không thể duyệt bài nói lúc này.");
        return;
      }
      setSavedOk(true);
      onApproved(submissionId, json.data.overallBand, json.data.evaluation);
      setTimeout(() => onClose(), 800);
    } catch {
      setError("Lỗi kết nối khi duyệt bài Speaking.");
    } finally {
      setSaving(false);
    }
  }

  const criteriaMeta: Array<{
    key: "fc" | "lr" | "gra" | "pr";
    code: string;
    label: string;
  }> = [
    { key: "fc", code: "FC", label: "Fluency & Coherence" },
    { key: "lr", code: "LR", label: "Lexical Resource" },
    { key: "gra", code: "GRA", label: "Grammatical Range & Accuracy" },
    { key: "pr", code: "PR", label: "Pronunciation" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="speaking-review-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                <Mic className="h-3.5 w-3.5" />
                Duyệt Speaking 30s
              </Badge>
              <Badge variant="emerald">
                Overall Band {evalState.overallBand.toFixed(1)}
              </Badge>
            </div>
            <h2
              id="speaking-review-title"
              className="mt-1.5 text-lg font-bold text-[var(--ink-primary)]"
            >
              {studentName} — {taskTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Student Voice Playback from private Supabase Storage */}
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-3.5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              Nghe lại bản thu âm của học sinh
            </p>
            {audioUnavailable ? (
              <p className="text-xs text-[var(--ink-muted)]">
                Bản thu âm này được nộp trước khi bật lưu trữ Audio (vui lòng xem Transcript bên dưới hoặc yêu cầu học sinh thu lại bản mới).
              </p>
            ) : (
              <audio
                controls
                preload="metadata"
                src={`/api/speaking/submissions/${encodeURIComponent(submissionId)}/audio`}
                onError={() => setAudioUnavailable(true)}
                className="w-full"
              />
            )}
          </div>

          {/* Transcript */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Transcript bài nói (AI chép lời)
            </label>
            <textarea
              rows={4}
              value={evalState.transcript}
              onChange={(e) =>
                setEvalState((p) => ({ ...p, transcript: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 text-sm leading-relaxed text-[var(--ink-primary)]"
            />
          </div>

          {/* 4 Criteria Band + Comments */}
          <div className="grid gap-3 sm:grid-cols-2">
            {criteriaMeta.map((c) => (
              <div
                key={c.key}
                className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--ink-primary)]">
                    {c.code} · {c.label}
                  </span>
                  <select
                    value={evalState.criteria[c.key].band}
                    onChange={(e) =>
                      updateCriterionBand(c.key, Number(e.target.value))
                    }
                    className="tabular-score rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-bold"
                  >
                    {BAND_STEPS.map((b) => (
                      <option key={b} value={b}>
                        {b.toFixed(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={evalState.criteria[c.key].commentVi}
                  onChange={(e) =>
                    updateCriterionComment(c.key, e.target.value)
                  }
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 text-xs"
                />
              </div>
            ))}
          </div>

          {/* Pronunciation Notes & Summary */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                Ghi chú Phát âm &amp; Ngữ điệu
              </label>
              <textarea
                rows={2}
                value={evalState.pronunciationNotesVi}
                onChange={(e) =>
                  setEvalState((p) => ({
                    ...p,
                    pronunciationNotesVi: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-md border border-[var(--border-hairline)] p-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                Nhận xét tổng quát gửi học sinh
              </label>
              <textarea
                rows={2}
                value={evalState.teacherSummaryVi}
                onChange={(e) =>
                  setEvalState((p) => ({
                    ...p,
                    teacherSummaryVi: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-md border border-[var(--border-hairline)] p-2 text-xs"
              />
            </div>
          </div>

          {/* Upgraded Band 7.5+ Spoken Responses */}
          {evalState.upgradedResponses.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Gợi ý nâng cấp câu nói lên Band 7.5+
              </p>
              {evalState.upgradedResponses.map((u, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-xs"
                >
                  <p className="text-rose-800 line-through">{u.originalSpoken}</p>
                  <p className="mt-1 font-semibold text-emerald-950">
                    → {u.upgradedBand75}
                  </p>
                  <p className="mt-0.5 text-[var(--ink-secondary)]">{u.tipVi}</p>
                </div>
              ))}
            </div>
          )}

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button type="button" disabled={saving || savedOk} onClick={handleApprove}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : savedOk ? (
              <Check className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {savedOk ? "Đã duyệt & mở điểm!" : "Duyệt & Mở điểm cho Học sinh"}
          </Button>
        </div>
      </div>
    </div>
  );
}
