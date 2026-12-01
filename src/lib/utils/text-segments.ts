import type { InlineAnnotation } from "@/lib/schemas/grading";

export type TextSegment =
  | {
      kind: "text";
      text: string;
      start: number;
      end: number;
    }
  | {
      kind: "annotation";
      text: string;
      start: number;
      end: number;
      annotation: InlineAnnotation;
    };

interface MatchedSpan {
  start: number;
  end: number;
  annotation: InlineAnnotation;
}

/**
 * Security Layer 1 (Zero-XSS Safe Inline Highlighting):
 * Splits raw `essayText` and verified `inlineAnnotations` into a sequential,
 * non-overlapping array of `TextSegment[]` so React renders pure JSX nodes
 * (never `dangerouslySetInnerHTML`), preserving 100% of original characters.
 */
export function buildTextSegments(
  essayText: string,
  annotations: ReadonlyArray<InlineAnnotation>
): TextSegment[] {
  if (!essayText) return [];

  const activeAnnotations = annotations.filter(
    (ann) =>
      ann.acceptedByTeacher !== false &&
      typeof ann.exactQuote === "string" &&
      ann.exactQuote.length > 0
  );

  if (activeAnnotations.length === 0) {
    return [
      {
        kind: "text",
        text: essayText,
        start: 0,
        end: essayText.length,
      },
    ];
  }

  // Locate each annotation's first genuine occurrence in essayText
  const candidates: MatchedSpan[] = [];
  for (const annotation of activeAnnotations) {
    const start = essayText.indexOf(annotation.exactQuote);
    if (start === -1) continue;
    candidates.push({
      start,
      end: start + annotation.exactQuote.length,
      annotation,
    });
  }

  // Sort by start offset ascending; if tied, prefer longer exactQuote
  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return b.end - a.end;
  });

  // Resolve overlaps safely: keep non-overlapping spans in document order
  const resolved: MatchedSpan[] = [];
  let cursor = 0;
  for (const span of candidates) {
    if (span.start < cursor) {
      continue;
    }
    resolved.push(span);
    cursor = span.end;
  }

  const segments: TextSegment[] = [];
  let pos = 0;

  for (const span of resolved) {
    if (span.start > pos) {
      segments.push({
        kind: "text",
        text: essayText.slice(pos, span.start),
        start: pos,
        end: span.start,
      });
    }

    segments.push({
      kind: "annotation",
      text: essayText.slice(span.start, span.end),
      start: span.start,
      end: span.end,
      annotation: span.annotation,
    });

    pos = span.end;
  }

  if (pos < essayText.length) {
    segments.push({
      kind: "text",
      text: essayText.slice(pos),
      start: pos,
      end: essayText.length,
    });
  }

  return segments;
}
