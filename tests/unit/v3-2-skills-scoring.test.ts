import test from "node:test";
import assert from "node:assert/strict";
import {
  convertScoreToIeltsBand,
  gradeQuizSubmission,
  stripAnswersForStudent,
  type QuizQuestion,
} from "../../src/lib/skills/ielts-scoring";
import { SAMPLE_SKILL_QUIZZES } from "../../src/lib/skills/sample-quizzes";

test("V3.2 Scoring: converts 40-question IELTS Reading & Listening scores accurately", () => {
  assert.equal(convertScoreToIeltsBand(40, 40, "READING"), 9.0);
  assert.equal(convertScoreToIeltsBand(30, 40, "READING"), 7.0);
  assert.equal(convertScoreToIeltsBand(23, 40, "READING"), 6.0);
  assert.equal(convertScoreToIeltsBand(32, 40, "LISTENING"), 7.5);
  assert.equal(convertScoreToIeltsBand(26, 40, "LISTENING"), 6.5);
  assert.equal(convertScoreToIeltsBand(0, 40, "READING"), 0.0);

  // Shorter practice test (5/5 -> 9.0, 4/5 -> 32/40 -> 7.0 Reading / 7.5 Listening)
  assert.equal(convertScoreToIeltsBand(5, 5, "READING"), 9.0);
  assert.equal(convertScoreToIeltsBand(4, 5, "LISTENING"), 7.5);
});

test("V3.2 Auto-Grader: handles MCQ, TFNG, and multi-answer FILL_BLANK (|) case-insensitively", () => {
  const questions: QuizQuestion[] = [
    {
      id: "q1",
      type: "TFNG",
      prompt: "Test TFNG",
      options: ["TRUE", "FALSE", "NOT GIVEN"],
      correctAnswer: "TRUE",
    },
    {
      id: "q2",
      type: "FILL_BLANK",
      prompt: "Within ___ years",
      correctAnswer: "three|3",
    },
    {
      id: "q3",
      type: "MCQ",
      prompt: "Pick B",
      options: ["A", "B"],
      correctAnswer: "B",
    },
  ];

  const graded = gradeQuizSubmission(
    questions,
    { q1: "  true ", q2: "3.", q3: "A" },
    "READING"
  );

  assert.equal(graded.correctCount, 2);
  assert.equal(graded.totalQuestions, 3);
  assert.equal(graded.details[0]?.isCorrect, true);
  assert.equal(graded.details[1]?.isCorrect, true);
  assert.equal(graded.details[2]?.isCorrect, false);
  assert.equal(graded.bandScore, 6.5);
});

test("V3.2 Security: stripAnswersForStudent removes correctAnswer and explanation completely", () => {
  const sample = SAMPLE_SKILL_QUIZZES[0]!;
  const stripped = stripAnswersForStudent(sample.questions);
  const serialized = JSON.stringify(stripped);
  assert.equal(serialized.includes("correctAnswer"), false);
  assert.equal(serialized.includes("explanation"), false);
  assert.equal(stripped.length, sample.questions.length);
});
