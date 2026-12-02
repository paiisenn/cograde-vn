import "server-only";

import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import {
  CriterionDetailSchema,
  GradingResultSchema,
  InlineAnnotationSchema,
  ParentReportCardSchema,
  VocabItemSchema,
  calculateIeltsOverallBand,
  type GradingResult,
} from "@/lib/schemas/grading";
import {
  applyHardBandCaps,
  countWords,
  filterExactQuoteAnnotations,
  wrapUntrustedEssay,
  type GradeRequestInput,
} from "@/lib/ai/safety-and-math";
import {
  buildExaminerSystemPrompt,
  buildLinguistSystemPrompt,
  buildParentReportSystemPrompt,
} from "@/lib/ai/prompts";

/**
 * Agent 2 (examinerAgent) strictly owns TR/TA & CC.
 */
const ExaminerOutputSchema = z.object({
  tr: CriterionDetailSchema,
  cc: CriterionDetailSchema,
  capSignals: z.object({
    missingOverview: z.boolean().default(false),
    missingPromptPart: z.boolean().default(false),
    mechanicalLinkers: z.boolean().default(false),
  }),
});

/**
 * Agent 3 (linguistAgent) strictly owns LR, GRA, inlineAnnotations, upgradedEssay & topVocabToLearn.
 */
const LinguistOutputSchema = z.object({
  lr: CriterionDetailSchema,
  gra: CriterionDetailSchema,
  overHalfSentencesHaveGrammarErrors: z.boolean().default(false),
  inlineAnnotations: z.array(InlineAnnotationSchema).max(25),
  upgradedEssay: z.string().min(1).max(8000),
  topVocabToLearn: z.array(VocabItemSchema).max(5),
});

function getGoogleApiKey(): string {
  return (
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    ""
  );
}

function hasGoogleKey(): boolean {
  return getGoogleApiKey().length > 0;
}

function hasOpenAiKey(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export function isAiConfigured(): boolean {
  return hasGoogleKey() || hasOpenAiKey();
}

/**
 * Runs `generateObject` against Gemini 2.5 Flash primary (supporting both
 * GOOGLE_GENERATIVE_AI_API_KEY and GEMINI_API_KEY), falling back to OpenAI GPT-4o-mini.
 */
async function generateStructuredWithFallback<T extends z.ZodTypeAny>(params: {
  schema: T;
  system: string;
  prompt: string;
}): Promise<z.infer<T>> {
  const errors: unknown[] = [];
  const googleApiKey = getGoogleApiKey();

  if (googleApiKey) {
    try {
      const googleProvider = createGoogleGenerativeAI({ apiKey: googleApiKey });
      const { object } = await generateObject({
        model: googleProvider("gemini-2.5-flash"),
        schema: params.schema,
        system: params.system,
        prompt: params.prompt,
        temperature: 0.2,
      });
      return object;
    } catch (err) {
      errors.push(err);
    }
  }

  if (hasOpenAiKey()) {
    const { object } = await generateObject({
      model: openai("gpt-4o-mini"),
      schema: params.schema,
      system: params.system,
      prompt: params.prompt,
      temperature: 0.2,
    });
    return object;
  }

  throw new Error(
    errors.length > 0 ? "AI_PROVIDER_FAILED" : "AI_PROVIDER_NOT_CONFIGURED"
  );
}

/**
 * Module A — 4-Agent Parallel Grading Pipeline (per `ghi-chu/06-dac-ta-module-a-ai-engine.md`):
 * 1. Input Sanitization & `<untrusted_student_essay>` Sandboxing
 * 2. Parallel Multi-Agent: Promise.all([examinerAgent(TR, CC), linguistAgent(LR, GRA, Annotations, Rewrite)])
 * 3. Deterministic Post-Processing: Hard Band Caps + IDP/BC Overall Band Math + 100% ExactQuote Filter
 * 4. ParentReportAgent (Zalo 4:5 Card in warm Vietnamese)
 */
export async function runGradingPipeline(
  input: GradeRequestInput
): Promise<GradingResult> {
  const wordCount = countWords(input.essayText);
  const wrappedEssay = wrapUntrustedEssay(input.essayText);

  const sanitizedPrompt = input.promptText
    .replace(/<\/?exam_prompt\b[^>]*>/gi, "[redacted_tag]")
    .trim();
  const safeStudentName = (input.studentName || "Học sinh")
    .replace(/[\r\n<>]/g, " ")
    .trim()
    .slice(0, 80);

  const userPrompt = [
    `ĐỀ BÀI (${input.taskType}):`,
    "<exam_prompt>",
    sanitizedPrompt,
    "</exam_prompt>",
    "",
    `SỐ TỪ THỰC TẾ: ${wordCount} từ.`,
    "",
    "BÀI LÀM CỦA HỌC SINH:",
    wrappedEssay,
  ].join("\n");

  // Stage 1: Parallel Agent 2 (TR/CC) + Agent 3 (LR/GRA + Annotations + Rewrite)
  const [examinerRaw, linguistRaw] = await Promise.all([
    generateStructuredWithFallback({
      schema: ExaminerOutputSchema,
      system: buildExaminerSystemPrompt(input.taskType, input.teacherStyleNote),
      prompt: userPrompt,
    }),
    generateStructuredWithFallback({
      schema: LinguistOutputSchema,
      system: buildLinguistSystemPrompt(input.teacherStyleNote),
      prompt: userPrompt,
    }),
  ]);

  // Stage 2: Deterministic hard band caps + official IDP/BC math + exactQuote filter
  const capped = applyHardBandCaps(
    {
      tr: examinerRaw.tr.band,
      cc: examinerRaw.cc.band,
      lr: linguistRaw.lr.band,
      gra: linguistRaw.gra.band,
    },
    {
      taskType: input.taskType,
      missingOverview: examinerRaw.capSignals.missingOverview,
      missingPromptPart: examinerRaw.capSignals.missingPromptPart,
      mechanicalLinkers: examinerRaw.capSignals.mechanicalLinkers,
      overHalfSentencesHaveGrammarErrors:
        linguistRaw.overHalfSentencesHaveGrammarErrors,
    }
  );

  const overallBand = calculateIeltsOverallBand(
    capped.tr,
    capped.cc,
    capped.lr,
    capped.gra
  );

  const verifiedAnnotations = filterExactQuoteAnnotations(
    input.essayText,
    linguistRaw.inlineAnnotations
  );

  // Stage 3: Agent 4 — Parent Report Agent (Zalo 4:5 card)
  const parentPrompt = [
    `Học sinh: ${safeStudentName}`,
    `Loại bài: ${input.taskType} (${wordCount} từ)`,
    `Band tổng: ${overallBand.toFixed(1)} (TR: ${capped.tr}, CC: ${capped.cc}, LR: ${capped.lr}, GRA: ${capped.gra})`,
    `Điểm mạnh TR/LR: ${[...examinerRaw.tr.strengthsVi, ...linguistRaw.lr.strengthsVi].slice(0, 3).join("; ")}`,
    `Cần cải thiện: ${[...examinerRaw.tr.improvementsVi, ...linguistRaw.gra.improvementsVi].slice(0, 3).join("; ")}`,
  ].join("\n");

  const parentReportCard = await generateStructuredWithFallback({
    schema: ParentReportCardSchema,
    system: buildParentReportSystemPrompt(),
    prompt: parentPrompt,
  });

  const finalResult: GradingResult = {
    taskType: input.taskType,
    wordCount,
    overallBand,
    criteria: {
      tr: { ...examinerRaw.tr, band: capped.tr },
      cc: { ...examinerRaw.cc, band: capped.cc },
      lr: { ...linguistRaw.lr, band: capped.lr },
      gra: { ...linguistRaw.gra, band: capped.gra },
    },
    inlineAnnotations: verifiedAnnotations,
    upgradedEssay: linguistRaw.upgradedEssay,
    topVocabToLearn: linguistRaw.topVocabToLearn,
    parentReportCard,
  };

  return GradingResultSchema.parse(finalResult);
}
