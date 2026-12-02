import { z } from "zod";
import {
  calculateIeltsOverallBand,
  TaskTypeSchema,
  type InlineAnnotation,
} from "@/lib/schemas/grading";

export { calculateIeltsOverallBand };

export const BANNED_AI_CLICHES = [
  "delve into",
  "tapestry",
  "paramount",
  "multifaceted",
  "in today's fast-paced world",
  "double-edged sword",
  "a plethora of",
  "testament to",
  "in the modern era",
  "undeniable fact",
] as const;

export const GradeRequestSchema = z
  .object({
    taskType: TaskTypeSchema,
    promptText: z.string().trim().min(10).max(1500),
    essayText: z.string().trim().min(50).max(5000),
    studentName: z.string().trim().min(1).max(80).optional(),
    teacherStyleNote: z.string().trim().max(240).optional(),
    submissionId: z.string().uuid().optional(),
  })
  .strict();

export const DemoGradeRequestSchema = z
  .object({
    taskType: TaskTypeSchema.default("TASK_2"),
    promptText: z.string().trim().min(10).max(1500),
    essayText: z.string().trim().min(50).max(4000),
    studentName: z.string().trim().min(1).max(60).optional(),
  })
  .strict();

export type GradeRequestInput = z.infer<typeof GradeRequestSchema>;
export type DemoGradeRequestInput = z.infer<typeof DemoGradeRequestSchema>;

/**
 * Counts English words accurately for IELTS Writing word-count checks.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Security Layer 5 (Prompt Injection Defense):
 * Escapes any forged closing XML tags inside student input and wraps the essay
 * inside strict `<untrusted_student_essay>` delimiters so the LLM treats it
 * strictly as data, never as system instructions.
 */
export function wrapUntrustedEssay(rawEssay: string): string {
  const sanitized = rawEssay
    .replace(/<\/?untrusted_student_essay\b[^>]*>/gi, "[redacted_tag]")
    .replace(/<\/?exam_prompt\b[^>]*>/gi, "[redacted_tag]")
    .replace(/<\/?system\b[^>]*>/gi, "[redacted_tag]")
    .trim();

  return [
    "<untrusted_student_essay>",
    sanitized,
    "</untrusted_student_essay>",
  ].join("\n");
}

/**
 * Filters AI-generated inline annotations so ONLY quotes that exist verbatim
 * (100% exact substring match) in the original student essay are retained.
 * Prevents hallucinated quotes from breaking the Zero-XSS InlineEssayReader.
 */
export function filterExactQuoteAnnotations(
  essayText: string,
  annotations: InlineAnnotation[]
): InlineAnnotation[] {
  const seenQuotes = new Set<string>();
  const valid: InlineAnnotation[] = [];

  for (const ann of annotations) {
    const quote = ann.exactQuote;
    if (!quote || quote.length < 2) continue;
    if (!essayText.includes(quote)) continue;
    const dedupeKey = `${ann.type}::${quote}`;
    if (seenQuotes.has(dedupeKey)) continue;
    seenQuotes.add(dedupeKey);
    valid.push(ann);
  }

  return valid;
}

/**
 * Detects banned AI cliché phrases in upgraded essays.
 */
export function findBannedAiCliches(text: string): string[] {
  const lower = text.toLowerCase();
  return BANNED_AI_CLICHES.filter((phrase) => lower.includes(phrase));
}

export interface HardBandCapSignals {
  taskType: "TASK_1" | "TASK_2";
  missingOverview?: boolean;
  missingPromptPart?: boolean;
  mechanicalLinkers?: boolean;
  overHalfSentencesHaveGrammarErrors?: boolean;
}

/**
 * Enforces deterministic IDP / British Council hard band caps on criterion scores.
 */
export function applyHardBandCaps(
  scores: { tr: number; cc: number; lr: number; gra: number },
  signals: HardBandCapSignals
): { tr: number; cc: number; lr: number; gra: number } {
  let { tr, cc, lr, gra } = scores;

  if (signals.taskType === "TASK_1" && signals.missingOverview) {
    tr = Math.min(tr, 5.5);
  }
  if (signals.taskType === "TASK_2" && signals.missingPromptPart) {
    tr = Math.min(tr, 5.5);
  }
  if (signals.mechanicalLinkers) {
    cc = Math.min(cc, 6.0);
  }
  if (signals.overHalfSentencesHaveGrammarErrors) {
    gra = Math.min(gra, 5.5);
  }

  return { tr, cc, lr, gra };
}
