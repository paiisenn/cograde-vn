"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type { InlineAnnotation } from "@/lib/schemas/grading";
import { buildTextSegments } from "@/lib/utils/text-segments";
import { cn } from "@/lib/utils";
import {
  ANNOTATION_META,
  AnnotationPopover,
} from "@/components/editor/AnnotationPopover";

interface InlineEssayReaderProps {
  essayText: string;
  annotations: ReadonlyArray<InlineAnnotation>;
  selectedAnnotationId: string | null;
  onSelectAnnotation: (id: string | null) => void;
  onAcceptAnnotation: (id: string) => void;
  onEditAnnotation: (
    id: string,
    suggestion: string,
    explanationVi: string
  ) => void;
  onIgnoreAnnotation: (id: string) => void;
}

/**
 * Security Layer 1 & Perf Layer P6:
 * - Uses `useMemo` + `buildTextSegments` to render pure React JSX nodes (zero `dangerouslySetInnerHTML`).
 * - Anchors popovers using `relative inline-block align-baseline` so they never overlap sticky Header z-50.
 * - Supports bidirectional selection scrolling when clicked from the right-hand sidebar.
 */
export function InlineEssayReader({
  essayText,
  annotations,
  selectedAnnotationId,
  onSelectAnnotation,
  onAcceptAnnotation,
  onEditAnnotation,
  onIgnoreAnnotation,
}: InlineEssayReaderProps) {
  const segments = useMemo(
    () => buildTextSegments(essayText, annotations),
    [essayText, annotations]
  );

  const markRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  useEffect(() => {
    if (!selectedAnnotationId) return;
    const node = markRefs.current[selectedAnnotationId];
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [selectedAnnotationId]);

  return (
    <div
      onClick={() => onSelectAnnotation(null)}
      className="essay-canvas whitespace-pre-wrap rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8"
    >
      {segments.map((segment) => {
        if (segment.kind === "text") {
          return (
            <React.Fragment key={`t-${segment.start}-${segment.end}`}>
              {segment.text}
            </React.Fragment>
          );
        }

        const { annotation } = segment;
        const meta = ANNOTATION_META[annotation.type];
        const isSelected = selectedAnnotationId === annotation.id;

        return (
          <span
            key={`a-${annotation.id}-${segment.start}`}
            ref={(el) => {
              markRefs.current[annotation.id] = el;
            }}
            className="relative inline-block align-baseline"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectAnnotation(isSelected ? null : annotation.id);
              }}
              aria-expanded={isSelected}
              className={cn(
                "inline rounded-sm px-0.5 text-left transition-colors duration-150",
                meta.highlightClass,
                isSelected &&
                  "ring-2 ring-[var(--brand-primary)] ring-offset-1"
              )}
            >
              {segment.text}
            </button>

            {isSelected && (
              <AnnotationPopover
                annotation={annotation}
                onAccept={onAcceptAnnotation}
                onEdit={onEditAnnotation}
                onIgnore={onIgnoreAnnotation}
                onClose={() => onSelectAnnotation(null)}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}
