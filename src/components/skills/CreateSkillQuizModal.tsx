"use client";

import { useState, type FormEvent } from "react";
import {
  BookOpen,
  Headphones,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  QuestionType,
  QuizQuestion,
  SkillType,
} from "@/lib/skills/ielts-scoring";
import { SAMPLE_SKILL_QUIZZES } from "@/lib/skills/sample-quizzes";

export interface CreatedSkillQuizRow {
  id: string;
  skill: SkillType;
  title: string;
  time_limit_minutes: number;
  share_slug: string;
  is_active: boolean;
  question_count: number;
  created_at: string;
}

interface CreateSkillQuizModalProps {
  classId: string;
  className: string;
  onClose: () => void;
  onCreated: (quiz: CreatedSkillQuizRow) => void;
}

export function CreateSkillQuizModal({
  classId,
  className,
  onClose,
  onCreated,
}: CreateSkillQuizModalProps) {
  const [skill, setSkill] = useState<SkillType>("READING");
  const [title, setTitle] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(15);
  const [passageText, setPassageText] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([
    {
      id: "q1",
      type: "TFNG",
      prompt: "",
      options: ["TRUE", "FALSE", "NOT GIVEN"],
      correctAnswer: "TRUE",
      explanation: "",
    },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchingSamples = SAMPLE_SKILL_QUIZZES.filter((s) => s.skill === skill);

  function applySample(sampleId: string) {
    const found = SAMPLE_SKILL_QUIZZES.find((s) => s.id === sampleId);
    if (!found) return;
    setSkill(found.skill);
    setTitle(found.title);
    setTimeLimitMinutes(found.timeLimitMinutes);
    setPassageText(found.passageText);
    setAudioUrl(found.audioUrl ?? "");
    setQuestions(found.questions.map((q) => ({ ...q })));
    setError(null);
  }

  function addQuestion(type: QuestionType = "MCQ") {
    const nextIdx = questions.length + 1;
    const base: QuizQuestion =
      type === "TFNG"
        ? {
            id: `q${nextIdx}`,
            type: "TFNG",
            prompt: "",
            options: ["TRUE", "FALSE", "NOT GIVEN"],
            correctAnswer: "TRUE",
            explanation: "",
          }
        : type === "MCQ"
          ? {
              id: `q${nextIdx}`,
              type: "MCQ",
              prompt: "",
              options: ["A. ", "B. ", "C. ", "D. "],
              correctAnswer: "A. ",
              explanation: "",
            }
          : {
              id: `q${nextIdx}`,
              type,
              prompt: "",
              correctAnswer: "",
              explanation: "",
            };
    setQuestions((prev) => [...prev, base]);
  }

  function updateQuestion(idx: number, patch: Partial<QuizQuestion>) {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  }

  function removeQuestion(idx: number) {
    setQuestions((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanedQuestions: QuizQuestion[] = questions.map((q, idx) => ({
      id: q.id || `q${idx + 1}`,
      type: q.type,
      prompt: q.prompt.trim(),
      ...(q.options && q.options.length > 0
        ? { options: q.options.map((o) => o.trim()).filter(Boolean) }
        : {}),
      correctAnswer: q.correctAnswer.trim(),
      ...(q.explanation?.trim() ? { explanation: q.explanation.trim() } : {}),
    }));

    if (cleanedQuestions.some((q) => q.prompt.length < 2 || !q.correctAnswer)) {
      setError("Vui lòng nhập đầy đủ câu hỏi và đáp án đúng cho tất cả các câu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId,
          skill,
          title: title.trim(),
          passageText: passageText.trim(),
          audioUrl: audioUrl.trim() ? audioUrl.trim() : null,
          timeLimitMinutes,
          questions: cleanedQuestions,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: {
          quiz: {
            id: string;
            skill: SkillType;
            title: string;
            time_limit_minutes: number;
            share_slug: string;
            is_active: boolean;
            questions_json: QuizQuestion[];
            created_at: string;
          };
        };
        error?: { messageVi?: string };
      };

      if (!res.ok || !json.ok || !json.data) {
        setError(json.error?.messageVi || "Không thể tạo đề Reading/Listening.");
        return;
      }

      const qz = json.data.quiz;
      onCreated({
        id: qz.id,
        skill: qz.skill,
        title: qz.title,
        time_limit_minutes: qz.time_limit_minutes,
        share_slug: qz.share_slug,
        is_active: qz.is_active,
        question_count: Array.isArray(qz.questions_json)
          ? qz.questions_json.length
          : cleanedQuestions.length,
        created_at: qz.created_at,
      });
      onClose();
    } catch {
      setError("Lỗi kết nối khi tạo đề bài.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-skill-quiz-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="create-skill-quiz-title"
              className="text-lg font-bold text-[var(--ink-primary)]"
            >
              Giao bài Reading / Listening (Tự chấm 0s) — {className}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Hệ thống tự chấm theo thang Band IELTS chuẩn IDP/BC, tốn 0 lượt AI và hiển thị ngay trong hồ sơ học sinh.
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
          {/* Skill Switcher + Quick Sample Presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setSkill("READING")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold ${
                  skill === "READING"
                    ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                IELTS Reading
              </button>
              <button
                type="button"
                onClick={() => setSkill("LISTENING")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold ${
                  skill === "LISTENING"
                    ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                IELTS Listening
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand-accent-ink)]">
                <Sparkles className="h-3 w-3" />
                Đề mẫu 1-click:
              </span>
              {matchingSamples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => applySample(s.id)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--ink-primary)] hover:border-[var(--brand-primary)]"
                >
                  {s.title.replace(/^(Reading Mini-Test|Listening Section \d): /, "")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                Tiêu đề bài tập *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Reading Practice — Urban Micro-Forests"
                className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                Thời gian (phút)
              </label>
              <input
                type="number"
                min={5}
                max={90}
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(Number(e.target.value) || 15)}
                className="tabular-score mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {skill === "LISTENING" && (
            <div>
              <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                Link Audio MP3 / M4A (HTTPS — tùy chọn)
              </label>
              <input
                type="url"
                value={audioUrl}
                onChange={(e) => setAudioUrl(e.target.value)}
                placeholder="https://.../ielts-listening-section1.mp3"
                className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-[var(--ink-secondary)]">
              {skill === "READING"
                ? "Nội dung Bài đọc (Passage) *"
                : "Transcript / Hướng dẫn phần nghe"}
            </label>
            <textarea
              rows={5}
              required={skill === "READING"}
              value={passageText}
              onChange={(e) => setPassageText(e.target.value)}
              placeholder={
                skill === "READING"
                  ? "Dán bài đọc IELTS Reading vào đây..."
                  : "Dán transcript hoặc hướng dẫn làm bài Listening..."
              }
              className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm leading-relaxed"
            />
          </div>

          {/* Questions Builder */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--ink-primary)]">
                Danh sách câu hỏi ({questions.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addQuestion("TFNG")}
                >
                  <Plus className="h-3.5 w-3.5" />
                  T/F/NG
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addQuestion("MCQ")}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Trắc nghiệm
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addQuestion("FILL_BLANK")}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Điền từ
                </Button>
              </div>
            </div>

            <div className="space-y-2.5">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--ink-primary)]">
                      Câu {idx + 1} · {q.type}
                    </span>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(idx)}
                        className="text-[var(--ink-muted)] hover:text-red-600"
                        title="Xóa câu này"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    value={q.prompt}
                    onChange={(e) =>
                      updateQuestion(idx, { prompt: e.target.value })
                    }
                    placeholder="Nhập nội dung câu hỏi..."
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                  />

                  {(q.type === "MCQ" || q.type === "MATCHING") && (
                    <input
                      type="text"
                      value={(q.options ?? []).join(" | ")}
                      onChange={(e) =>
                        updateQuestion(idx, {
                          options: e.target.value
                            .split("|")
                            .map((s) => s.trim()),
                        })
                      }
                      placeholder="Các lựa chọn cách nhau bằng dấu | (VD: A. Option 1 | B. Option 2 | C. Option 3)"
                      className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                    />
                  )}

                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={q.correctAnswer}
                      onChange={(e) =>
                        updateQuestion(idx, { correctAnswer: e.target.value })
                      }
                      placeholder={
                        q.type === "FILL_BLANK"
                          ? "Đáp án đúng (nhiều đáp án cách nhau bằng |)"
                          : "Đáp án đúng chính xác"
                      }
                      className="w-full rounded border border-emerald-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={q.explanation ?? ""}
                      onChange={(e) =>
                        updateQuestion(idx, { explanation: e.target.value })
                      }
                      placeholder="Giải thích ngắn (hiện sau khi HS nộp)"
                      className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ))}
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
              Tạo đề &amp; Lấy link làm bài
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
