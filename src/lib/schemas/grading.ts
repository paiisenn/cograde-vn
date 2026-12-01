import { z } from "zod";

/**
 * Single Source of Truth for IELTS Writing Grading Results (CoGrade.vn V2)
 * Shared contract across Module A (AI Engine), Module B (Teacher Studio),
 * Module C (Exam & Zalo Parent Card), and Module D (Demo & Dashboard).
 */

export const IeltsBandScoreSchema = z
  .number()
  .min(0)
  .max(9)
  .refine((val) => Math.round(val * 2) === val * 2, {
    message: "Band score must be in 0.5 increments between 0.0 and 9.0",
  });

export const TaskTypeSchema = z.enum(["TASK_1", "TASK_2"]);

export const AnnotationTypeSchema = z.enum([
  "GRAMMAR_ERROR",
  "VOCAB_UPGRADE",
  "COHERENCE_TIP",
  "PRAISE",
]);

export const InlineAnnotationSchema = z
  .object({
    id: z.string().min(1).max(64),
    type: AnnotationTypeSchema,
    exactQuote: z.string().min(1).max(300),
    suggestion: z.string().max(400),
    explanationVi: z.string().min(1).max(600),
    acceptedByTeacher: z.boolean().default(true),
  })
  .strict();

export const CriterionDetailSchema = z
  .object({
    band: IeltsBandScoreSchema,
    summaryVi: z.string().min(1).max(800),
    strengthsVi: z.array(z.string().min(1).max(300)).max(6),
    improvementsVi: z.array(z.string().min(1).max(300)).max(6),
  })
  .strict();

export const VocabItemSchema = z
  .object({
    term: z.string().min(1).max(120),
    meaningVi: z.string().min(1).max(250),
    exampleInContext: z.string().min(1).max(400),
  })
  .strict();

export const ParentReportCardSchema = z
  .object({
    studentAttitudeVi: z.string().min(1).max(500),
    keyStrengthVi: z.string().min(1).max(500),
    nextWeekFocusVi: z.string().min(1).max(500),
  })
  .strict();

export const GradingResultSchema = z
  .object({
    taskType: TaskTypeSchema,
    wordCount: z.number().int().nonnegative(),
    overallBand: IeltsBandScoreSchema,
    criteria: z
      .object({
        tr: CriterionDetailSchema,
        cc: CriterionDetailSchema,
        lr: CriterionDetailSchema,
        gra: CriterionDetailSchema,
      })
      .strict(),
    inlineAnnotations: z.array(InlineAnnotationSchema).max(25),
    upgradedEssay: z.string().min(1).max(8000),
    topVocabToLearn: z.array(VocabItemSchema).max(5),
    parentReportCard: ParentReportCardSchema,
  })
  .strict();

export type TaskType = z.infer<typeof TaskTypeSchema>;
export type AnnotationType = z.infer<typeof AnnotationTypeSchema>;
export type InlineAnnotation = z.infer<typeof InlineAnnotationSchema>;
export type CriterionDetail = z.infer<typeof CriterionDetailSchema>;
export type VocabItem = z.infer<typeof VocabItemSchema>;
export type ParentReportCard = z.infer<typeof ParentReportCardSchema>;
export type GradingResult = z.infer<typeof GradingResultSchema>;

/**
 * Official IDP / British Council IELTS Overall Band rounding rule:
 * .25 -> .5, .75 -> 1.0, .125 -> .0, .625 -> .5
 */
export function calculateIeltsOverallBand(
  tr: number,
  cc: number,
  lr: number,
  gra: number
): number {
  const avg = (tr + cc + lr + gra) / 4;
  return Math.round(avg * 2) / 2;
}
