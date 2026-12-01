"use client";

import React, { useMemo, useState } from "react";
import type { InlineAnnotation } from "@/lib/schemas/grading";
import { buildTextSegments } from "@/lib/utils/text-segments";
import { ANNOTATION_META } from "@/components/editor/AnnotationPopover";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ReadOnlyEssayHighlightProps {
  essayText: string;
  annotations: ReadonlyArray<InlineAnnotation>;
}

/**
 * Security Layer 1 (Zero-XSS):
 * Renders student essay & teacher-approved inline annotations as pure React JSX nodes
 * in Read-Only mode for `/report/[slug]` (students & parents).
 */
export function ReadOnlyEssayHighlight({
  essayText,
  annotations,
}: ReadOnlyEssayHighlightProps) {
  const segments = useMemo(
    () => buildTextSegments(essayText, annotations),
    [essayText, annotations]
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    annotations[0]?.id ?? null
  );

  const selectedAnnotation =
    annotations.find((ann) => ann.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="grammar">Ngữ pháp</Badge>
        <Badge variant="vocab">Từ vựng</Badge>
        <Badge variant="coherence">Mạch văn</Badge>
        <Badge variant="praise">Điểm sáng</Badge>
      </div>

      <div className="essay-canvas whitespace-pre-wrap rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-7">
        {segments.map((segment) => {
          if (segment.kind === "text") {
            return (
              <React.Fragment key={`rt-${segment.start}-${segment.end}`}>
                {segment.text}
              </React.Fragment>
            );
          }

          const { annotation } = segment;
          const meta = ANNOTATION_META[annotation.type];
          const isSelected = selectedId === annotation.id;

          return (
            <button
              key={`ra-${annotation.id}-${segment.start}`}
              type="button"
              onClick={() => setSelectedId(annotation.id)}
              className={cn(
                "inline rounded-sm px-0.5 text-left transition-colors duration-150",
                meta.highlightClass,
                isSelected &&
                  "ring-2 ring-[var(--brand-primary)] ring-offset-1"
              )}
            >
              {segment.text}
            </button>
          );
        })}
      </div>

      {selectedAnnotation && (
        <div
          aria-live="polite"
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <Badge variant={ANNOTATION_META[selectedAnnotation.type].badgeVariant}>
            {ANNOTATION_META[selectedAnnotation.type].labelVi}
          </Badge>

          <p className="mt-2.5 text-sm font-semibold text-[var(--ink-primary)]">
            <span className="text-[var(--ink-muted)] line-through">
              {selectedAnnotation.exactQuote}
            </span>
            {selectedAnnotation.suggestion && (
              <>
                {" "}
                <span className="text-[var(--brand-accent-ink)]">
                  {selectedAnnotation.suggestion}
                </span>
              </>
            )}
          </p>

          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {selectedAnnotation.explanationVi}
          </p>
        </div>
      )}
    </div>
  );
}
