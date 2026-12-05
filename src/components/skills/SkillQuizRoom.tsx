"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Loader2,
  Send,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  GradedQuizResult,
  SkillType,
  StudentQuizQuestion,
} from "@/lib/skills/ielts-scoring";
import { cn } from "@/lib/utils";

interface SkillQuizRoomProps {
  slug: string;
  skill: SkillType;
  title: string;
  passageText: string;
  audioUrl: string | null;
  timeLimitMinutes: number;
  questions: StudentQuizQuestion[];
  initialStudentName?: string;
}

export function SkillQuizRoom({
  slug,
  skill,
  title,
  passageText,
  audioUrl,
  timeLimitMinutes,
  questions,
  initialStudentName = "",
}: SkillQuizRoomProps) {
  const [studentName, setStudentName] = useState(initialStudentName);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [mobilePane, setMobilePane] = useState<"passage" | "questions">(
    skill === "READING" ? "passage" : "questions"
  );
  const [secondsLeft, setSecondsLeft] = useState(timeLimitMinutes * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GradedQuizResult | null>(null);

  useEffect(() => {
    if (result) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [result]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const answeredCount = questions.filter(
    (q) => (answers[q.id] ?? "").trim().length > 0
  ).length;

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/quizzes/${encodeURIComponent(slug)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: studentName.trim() || undefined,
          answers,
          durationSeconds: elapsedSeconds,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { result: GradedQuizResult };
        error?: { messageVi?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setError(json.error?.messageVi || "Không thể nộp bài lúc này.");
        return;
      }
      setResult(json.data.result);
    } catch {
      setError("Lỗi kết nối khi nộp bài. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col lg:h-[calc(100vh-64px)] lg:overflow-hidden">
      {/* Top Exam Bar */}
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {skill === "LISTENING" ? (
                  <Headphones className="h-3.5 w-3.5" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5" />
                )}
                IELTS {skill === "LISTENING" ? "Listening" : "Reading"}
              </Badge>
              <h1 className="truncate text-sm font-bold text-[var(--ink-primary)] sm:text-base">
                {title}
              </h1>
            </div>
            <p className="tabular-score mt-0.5 text-xs text-[var(--ink-muted)]">
              Đã trả lời {answeredCount}/{questions.length} câu
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!result && (
              <div
                className={cn(
                  "tabular-score inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-bold",
                  secondsLeft <= 120
                    ? "border-red-300 bg-red-50 text-red-700"
                    : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                )}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
              </div>
            )}

            {!result && (
              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Nộp bài &amp; Chấm điểm
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Instant 0s Result View */}
      {result ? (
        <div className="mx-auto w-full max-w-4xl flex-1 space-y-6 overflow-y-auto px-4 py-8 sm:px-6">
          <div className="rounded-xl border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] p-6 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-accent-ink)]">
              Kết quả tự chấm chuẩn IDP/BC
            </p>
            <p className="tabular-score mt-2 text-5xl font-bold text-[var(--brand-accent-ink)]">
              Band {result.bandScore.toFixed(1)}
            </p>
            <p className="tabular-score mt-1 text-sm font-medium text-[var(--ink-secondary)]">
              Đúng <strong>{result.correctCount}</strong> / {result.totalQuestions} câu
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link
                href="/student/dashboard"
                className="cg-pressable inline-flex min-h-[40px] items-center rounded-md bg-[var(--brand-primary)] px-4 text-xs font-semibold text-[var(--brand-on-primary)]"
              >
                Về Cổng Học sinh
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setResult(null);
                  setAnswers({});
                  setSecondsLeft(timeLimitMinutes * 60);
                  setElapsedSeconds(0);
                }}
              >
                Làm lại bài này
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              Chi tiết đáp án &amp; giải thích từng câu
            </h2>
            {result.details.map((d, idx) => (
              <div
                key={d.id}
                className={cn(
                  "rounded-lg border p-4 text-sm",
                  d.isCorrect
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-rose-200 bg-rose-50/50"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-[var(--ink-primary)]">
                    Câu {idx + 1}. {d.prompt}
                  </p>
                  {d.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <span>
                    Bạn trả lời:{" "}
                    <strong className={d.isCorrect ? "text-emerald-800" : "text-rose-800"}>
                      {d.studentAnswer || "(Bỏ trống)"}
                    </strong>
                  </span>
                  {!d.isCorrect && (
                    <span>
                      Đáp án đúng:{" "}
                      <strong className="text-emerald-800">{d.correctAnswer}</strong>
                    </span>
                  )}
                </div>
                {d.explanation && (
                  <p className="mt-2 rounded bg-white/80 px-2.5 py-1.5 text-xs text-[var(--ink-secondary)]">
                    💡 {d.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Pane Switcher (< 1024px) */}
          <div className="sticky top-14 z-30 grid grid-cols-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 md:top-16 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePane("passage")}
              className={cn(
                "min-h-[40px] rounded-md text-xs font-semibold",
                mobilePane === "passage"
                  ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                  : "text-[var(--ink-secondary)]"
              )}
            >
              {skill === "LISTENING" ? "Audio & Hướng dẫn" : "Bài đọc (Passage)"}
            </button>
            <button
              type="button"
              onClick={() => setMobilePane("questions")}
              className={cn(
                "min-h-[40px] rounded-md text-xs font-semibold",
                mobilePane === "questions"
                  ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                  : "text-[var(--ink-secondary)]"
              )}
            >
              Câu hỏi ({answeredCount}/{questions.length})
            </button>
          </div>

          {/* Main Split-Screen Workspace */}
          <div className="mx-auto grid w-full max-w-7xl flex-1 lg:min-h-0 lg:grid-cols-12">
            {/* Left Pane: Passage / Audio */}
            <section
              className={cn(
                "space-y-4 overflow-y-auto border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6 lg:col-span-6 lg:block lg:border-b-0 lg:border-r lg:p-8",
                mobilePane === "passage" ? "block" : "hidden"
              )}
            >
              {skill === "LISTENING" && audioUrl && (
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                  <p className="mb-2 text-xs font-bold text-[var(--ink-primary)]">
                    Trình phát Audio IELTS Listening
                  </p>
                  <audio controls src={audioUrl} className="w-full" />
                </div>
              )}

              {passageText ? (
                <div className="essay-canvas whitespace-pre-wrap">
                  {passageText}
                </div>
              ) : (
                <p className="text-sm text-[var(--ink-muted)]">
                  Nghe file Audio và trả lời các câu hỏi bên phải.
                </p>
              )}
            </section>

            {/* Right Pane: Questions */}
            <section
              className={cn(
                "space-y-4 overflow-y-auto p-4 sm:p-6 lg:col-span-6 lg:block lg:p-8",
                mobilePane === "questions" ? "block" : "hidden"
              )}
            >
              {!initialStudentName && (
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Họ và tên học sinh
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Nhập họ tên của bạn..."
                    className="mt-1 w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
                  />
                </div>
              )}

              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                  >
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      <span className="mr-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-xs font-bold">
                        {idx + 1}
                      </span>
                      {q.prompt}
                    </p>

                    {q.type === "FILL_BLANK" ? (
                      <input
                        type="text"
                        value={answers[q.id] ?? ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: e.target.value,
                          }))
                        }
                        placeholder="Nhập đáp án của bạn..."
                        className="mt-3 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--brand-primary)] focus:outline-none"
                      />
                    ) : (
                      <div className="mt-3 space-y-2">
                        {(
                          q.options ??
                          (q.type === "TFNG"
                            ? ["TRUE", "FALSE", "NOT GIVEN"]
                            : [])
                        ).map((opt) => {
                          const selected = answers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                              }
                              className={cn(
                                "flex w-full items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm",
                                selected
                                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                              )}
                            >
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <Button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="w-full"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Nộp bài &amp; Xem điểm Band ngay
                </Button>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
