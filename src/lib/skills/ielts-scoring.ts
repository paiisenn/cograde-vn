import { z } from "zod";

export const SkillTypeSchema = z.enum(["READING", "LISTENING"]);
export type SkillType = z.infer<typeof SkillTypeSchema>;

export const QuestionTypeSchema = z.enum([
  "MCQ",
  "TFNG",
  "FILL_BLANK",
  "MATCHING",
]);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const QuizQuestionSchema = z
  .object({
    id: z.string().trim().min(1).max(40),
    type: QuestionTypeSchema,
    prompt: z.string().trim().min(2).max(600),
    options: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
    /**
     * For FILL_BLANK, multiple accepted answers can be separated by `|`
     * e.g. "solar power|solar energy"
     */
    correctAnswer: z.string().trim().min(1).max(200),
    explanation: z.string().trim().max(400).optional(),
  })
  .strict();

export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export interface StudentQuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
}

export const CreateSkillQuizSchema = z
  .object({
    classId: z.string().uuid().nullable().optional(),
    skill: SkillTypeSchema,
    title: z
      .string()
      .trim()
      .min(2, "Tiêu đề bài tập tối thiểu 2 ký tự.")
      .max(160),
    passageText: z.string().trim().max(15000).default(""),
    audioUrl: z
      .string()
      .trim()
      .regex(/^https:\/\/[^\s"'<>]+$/, "Link audio phải bắt đầu bằng https://")
      .nullable()
      .optional(),
    timeLimitMinutes: z.number().int().min(5).max(90).default(20),
    questions: z
      .array(QuizQuestionSchema)
      .min(1, "Cần ít nhất 1 câu hỏi.")
      .max(40, "Tối đa 40 câu hỏi mỗi đề."),
  })
  .strict();

export const SubmitSkillQuizSchema = z
  .object({
    studentName: z.string().trim().min(1).max(80).optional(),
    answers: z.record(z.string().max(40), z.string().max(200)),
    durationSeconds: z.number().int().min(0).max(14400).optional(),
  })
  .strict();

/**
 * Official IDP/BC 40-question IELTS Academic Reading & Listening band conversion table.
 * For shorter practice quizzes (e.g. 5–20 questions), scales proportionally to 40-question equivalent.
 */
export function convertScoreToIeltsBand(
  correctCount: number,
  totalQuestions: number,
  skill: SkillType
): number {
  if (totalQuestions <= 0 || correctCount <= 0) return 0.0;
  const clamped = Math.min(correctCount, totalQuestions);
  const scaled40 = Math.round((clamped / totalQuestions) * 40);

  if (skill === "LISTENING") {
    if (scaled40 >= 39) return 9.0;
    if (scaled40 >= 37) return 8.5;
    if (scaled40 >= 35) return 8.0;
    if (scaled40 >= 32) return 7.5;
    if (scaled40 >= 30) return 7.0;
    if (scaled40 >= 26) return 6.5;
    if (scaled40 >= 23) return 6.0;
    if (scaled40 >= 18) return 5.5;
    if (scaled40 >= 16) return 5.0;
    if (scaled40 >= 13) return 4.5;
    if (scaled40 >= 10) return 4.0;
    if (scaled40 >= 6) return 3.5;
    if (scaled40 >= 4) return 3.0;
    return 2.5;
  }

  // Academic Reading
  if (scaled40 >= 39) return 9.0;
  if (scaled40 >= 37) return 8.5;
  if (scaled40 >= 35) return 8.0;
  if (scaled40 >= 33) return 7.5;
  if (scaled40 >= 30) return 7.0;
  if (scaled40 >= 27) return 6.5;
  if (scaled40 >= 23) return 6.0;
  if (scaled40 >= 19) return 5.5;
  if (scaled40 >= 15) return 5.0;
  if (scaled40 >= 13) return 4.5;
  if (scaled40 >= 10) return 4.0;
  if (scaled40 >= 8) return 3.5;
  if (scaled40 >= 6) return 3.0;
  return 2.5;
}

function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"()]+/g, "")
    .replace(/\s+/g, " ");
}

/**
 * Security Layer: NEVER expose `correctAnswer` or `explanation` to students before submission.
 */
export function stripAnswersForStudent(
  questions: QuizQuestion[]
): StudentQuizQuestion[] {
  return questions.map((q) => ({
    id: q.id,
    type: q.type,
    prompt: q.prompt,
    ...(q.options ? { options: q.options } : {}),
  }));
}

export interface GradedQuestionDetail {
  id: string;
  type: QuestionType;
  prompt: string;
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation?: string;
}

export interface GradedQuizResult {
  correctCount: number;
  totalQuestions: number;
  bandScore: number;
  details: GradedQuestionDetail[];
}

export function gradeQuizSubmission(
  questions: QuizQuestion[],
  studentAnswers: Record<string, string>,
  skill: SkillType
): GradedQuizResult {
  let correctCount = 0;

  const details: GradedQuestionDetail[] = questions.map((q) => {
    const rawStudent = (studentAnswers[q.id] ?? "").trim();
    const normStudent = normalizeAnswer(rawStudent);

    const acceptedList = q.correctAnswer
      .split("|")
      .map((part) => normalizeAnswer(part))
      .filter((part) => part.length > 0);

    const isCorrect =
      normStudent.length > 0 && acceptedList.includes(normStudent);

    if (isCorrect) correctCount += 1;

    return {
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      studentAnswer: rawStudent,
      correctAnswer: q.correctAnswer.split("|")[0]?.trim() ?? q.correctAnswer,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const bandScore = convertScoreToIeltsBand(
    correctCount,
    questions.length,
    skill
  );

  return {
    correctCount,
    totalQuestions: questions.length,
    bandScore,
    details,
  };
}
