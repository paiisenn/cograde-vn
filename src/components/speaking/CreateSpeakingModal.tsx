"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Mic, Plus, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SpeakingPart } from "@/lib/speaking/speaking-schema";
import { SAMPLE_SPEAKING_TASKS } from "@/lib/speaking/sample-speaking-tasks";

export interface CreatedSpeakingTaskRow {
  id: string;
  part: SpeakingPart;
  title: string;
  prompt_text: string;
  prep_seconds: number;
  max_record_seconds: number;
  share_slug: string;
  is_active: boolean;
  created_at: string;
}

interface CreateSpeakingModalProps {
  classId: string;
  className: string;
  onClose: () => void;
  onCreated: (task: CreatedSpeakingTaskRow) => void;
}

export function CreateSpeakingModal({
  classId,
  className,
  onClose,
  onCreated,
}: CreateSpeakingModalProps) {
  const [part, setPart] = useState<SpeakingPart>("PART_2");
  const [title, setTitle] = useState("");
  const [promptText, setPromptText] = useState("");
  const [bulletsText, setBulletsText] = useState("");
  const [prepSeconds, setPrepSeconds] = useState(60);
  const [maxRecordSeconds, setMaxRecordSeconds] = useState(120);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchingSamples = SAMPLE_SPEAKING_TASKS.filter((s) => s.part === part);

  function applySample(sampleId: string) {
    const found = SAMPLE_SPEAKING_TASKS.find((s) => s.id === sampleId);
    if (!found) return;
    setPart(found.part);
    setTitle(found.title);
    setPromptText(found.promptText);
    setBulletsText(found.cueCardBullets.join("\n"));
    setPrepSeconds(found.prepSeconds);
    setMaxRecordSeconds(found.maxRecordSeconds);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const cueCardBullets = bulletsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .slice(0, 6);

      const res = await fetch("/api/speaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId,
          part,
          title: title.trim(),
          promptText: promptText.trim(),
          cueCardBullets,
          prepSeconds,
          maxRecordSeconds,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { task: CreatedSpeakingTaskRow };
        error?: { messageVi?: string };
      };

      if (!res.ok || !json.ok || !json.data) {
        setError(json.error?.messageVi || "Không thể tạo đề Speaking.");
        return;
      }

      onCreated(json.data.task);
      onClose();
    } catch {
      setError("Lỗi kết nối khi tạo đề Speaking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-speaking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="create-speaking-modal-title"
              className="flex items-center gap-2 text-lg font-bold text-[var(--ink-primary)]"
            >
              <Mic className="h-4 w-4 text-[var(--brand-accent-ink)]" />
              Giao đề IELTS Speaking — {className}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Học sinh thu âm trực tiếp trên điện thoại/máy tính, AI tự chép lời &amp; chấm nháp 4 tiêu chí FC/LR/GRA/PR.
            </p>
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Part Selector + Sample 1-Click */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 text-xs font-semibold">
              {(
                [
                  ["PART_1", "Part 1"],
                  ["PART_2", "Part 2 (Cue Card)"],
                  ["PART_3", "Part 3"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPart(key);
                    setPrepSeconds(key === "PART_2" ? 60 : 15);
                    setMaxRecordSeconds(key === "PART_1" ? 90 : 120);
                  }}
                  className={`rounded px-2.5 py-1.5 ${
                    part === key
                      ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand-accent-ink)]">
                <Sparkles className="h-3 w-3" />
                Mẫu 1-click:
              </span>
              {matchingSamples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => applySample(s.id)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--ink-primary)] hover:border-[var(--brand-primary)]"
                >
                  {s.title.replace(/^Part \d:\s*/, "")}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ink-secondary)]">
              Tiêu đề đề Speaking *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Part 2 — Describe a useful skill you learned"
              className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ink-secondary)]">
              Câu hỏi chính (Prompt) *
            </label>
            <textarea
              rows={3}
              required
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="Nhập câu hỏi IELTS Speaking..."
              className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm"
            />
          </div>

          {part === "PART_2" && (
            <div>
              <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                Các ý gợi ý trên Cue Card (mỗi ý 1 dòng)
              </label>
              <textarea
                rows={4}
                value={bulletsText}
                onChange={(e) => setBulletsText(e.target.value)}
                placeholder={"What the skill is\nHow you learned it\nAnd explain why it is useful"}
                className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                Thời gian chuẩn bị (giây)
              </label>
              <input
                type="number"
                min={0}
                max={180}
                value={prepSeconds}
                onChange={(e) => setPrepSeconds(Number(e.target.value) || 0)}
                className="tabular-score mt-1 w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                Thời lượng thu tối đa (giây)
              </label>
              <input
                type="number"
                min={30}
                max={300}
                value={maxRecordSeconds}
                onChange={(e) =>
                  setMaxRecordSeconds(Number(e.target.value) || 120)
                }
                className="tabular-score mt-1 w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Tạo đề &amp; Lấy link thu âm
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
