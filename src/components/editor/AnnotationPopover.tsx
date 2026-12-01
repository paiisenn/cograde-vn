"use client";

import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import type { AnnotationType, InlineAnnotation } from "@/lib/schemas/grading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const ANNOTATION_META: Record<
  AnnotationType,
  {
    labelVi: string;
    badgeVariant: "grammar" | "vocab" | "coherence" | "praise";
    highlightClass: string;
  }
> = {
  GRAMMAR_ERROR: {
    labelVi: "Lỗi ngữ pháp",
    badgeVariant: "grammar",
    highlightClass: "hl-grammar",
  },
  VOCAB_UPGRADE: {
    labelVi: "Nâng cấp từ vựng",
    badgeVariant: "vocab",
    highlightClass: "hl-vocab",
  },
  COHERENCE_TIP: {
    labelVi: "Mạch liên kết",
    badgeVariant: "coherence",
    highlightClass: "hl-coherence",
  },
  PRAISE: {
    labelVi: "Điểm sáng",
    badgeVariant: "praise",
    highlightClass: "hl-praise",
  },
};

interface AnnotationPopoverProps {
  annotation: InlineAnnotation;
  onAccept: (id: string) => void;
  onEdit: (id: string, suggestion: string, explanationVi: string) => void;
  onIgnore: (id: string) => void;
  onClose: () => void;
}

/**
 * Origin-aware teacher review popover (z-40 — strictly below sticky SiteHeader z-50).
 * Anchored directly by InlineEssayReader's `relative inline-block align-baseline` wrapper.
 */
export function AnnotationPopover({
  annotation,
  onAccept,
  onEdit,
  onIgnore,
  onClose,
}: AnnotationPopoverProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftSuggestion, setDraftSuggestion] = useState(annotation.suggestion);
  const [draftExplanation, setDraftExplanation] = useState(
    annotation.explanationVi
  );

  const meta = ANNOTATION_META[annotation.type];

  function handleSaveEdit() {
    onEdit(
      annotation.id,
      draftSuggestion.trim() || annotation.suggestion,
      draftExplanation.trim() || annotation.explanationVi
    );
    setIsEditing(false);
  }

  return (
    <div
      role="dialog"
      aria-label={`Duyệt chú thích: ${meta.labelVi}`}
      onClick={(e) => e.stopPropagation()}
      className="cg-popover absolute left-0 top-full z-40 mt-2 w-[320px] max-w-[calc(100vw-2rem)] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 font-sans text-left shadow-lg sm:w-[360px]"
    >
      <div className="flex items-center justify-between gap-2">
        <Badge variant={meta.badgeVariant}>{meta.labelVi}</Badge>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp chú thích"
          className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {!isEditing ? (
        <>
          <div className="mt-3 rounded-md bg-[var(--bg-canvas)] p-2.5 text-sm leading-snug">
            <p className="text-[var(--ink-muted)] line-through">
              {annotation.exactQuote}
            </p>
            {annotation.suggestion && (
              <p className="mt-1 font-semibold text-[var(--brand-accent-ink)]">
                {annotation.suggestion}
              </p>
            )}
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {annotation.explanationVi}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
            <Button
              size="sm"
              variant="emerald"
              onClick={() => {
                onAccept(annotation.id);
                onClose();
              }}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Giữ
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsEditing(true)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Sửa
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                onIgnore(annotation.id);
                onClose();
              }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Bỏ qua
            </Button>
          </div>
        </>
      ) : (
        <div className="mt-3 space-y-3">
          <div>
            <label
              htmlFor={`edit-sug-${annotation.id}`}
              className="block text-xs font-medium text-[var(--ink-primary)]"
            >
              Gợi ý thay thế
            </label>
            <input
              id={`edit-sug-${annotation.id}`}
              type="text"
              value={draftSuggestion}
              onChange={(e) => setDraftSuggestion(e.target.value)}
              className="mt-1 block min-h-[38px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor={`edit-exp-${annotation.id}`}
              className="block text-xs font-medium text-[var(--ink-primary)]"
            >
              Giải thích tiếng Việt
            </label>
            <textarea
              id={`edit-exp-${annotation.id}`}
              rows={3}
              value={draftExplanation}
              onChange={(e) => setDraftExplanation(e.target.value)}
              className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs leading-relaxed text-[var(--ink-primary)]"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsEditing(false)}
            >
              Hủy
            </Button>
            <Button size="sm" variant="default" onClick={handleSaveEdit}>
              Lưu sửa đổi
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
