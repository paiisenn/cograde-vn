"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PendingAiGradePanelProps {
  submissionId: string;
  studentName: string;
  classNameLabel: string;
  submittedDateVi: string;
  taskType: "TASK_1" | "TASK_2";
  promptText: string;
  essayText: string;
  aiConfigured: boolean;
}

export function PendingAiGradePanel({
  submissionId,
  studentName,
  classNameLabel,
  submittedDateVi,
  taskType,
  promptText,
  essayText,
  aiConfigured,
}: PendingAiGradePanelProps) {
  const router = useRouter();
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRunAiGrade() {
    setGrading(true);
    setError(null);
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          taskType,
          promptText,
          essayText,
          studentName,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: { messageVi?: string };
      };
      if (!res.ok || !json.ok) {
        setError(
          json.error?.messageVi ||
            "Không thể chạy chấm nháp AI lúc này. Vui lòng thử lại."
        );
        return;
      }
      router.refresh();
    } catch {
      setError("Kết nối gián đoạn khi gọi AI chấm bài.");
    } finally {
      setGrading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Quay lại Tổng quan
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-[var(--ink-primary)]">
              Bài nộp của {studentName}
            </h1>
            <Badge variant="secondary">{classNameLabel}</Badge>
            <Badge variant="vocab">Chờ chấm nháp AI</Badge>
          </div>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Nộp ngày {submittedDateVi} • {taskType === "TASK_1" ? "Task 1" : "Task 2"}
          </p>
        </div>

        <Button
          type="button"
          onClick={handleRunAiGrade}
          disabled={grading || !aiConfigured}
        >
          {grading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {grading
            ? "Đang chạy 4 AI Agents..."
            : "Chấm nháp bằng AI ngay (1 lượt)"}
        </Button>
      </div>

      {!aiConfigured && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <strong>Chưa cấu hình API Key AI:</strong> Hệ thống cần{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
            GOOGLE_GENERATIVE_AI_API_KEY
          </code>{" "}
          hoặc{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
            OPENAI_API_KEY
          </code>{" "}
          trong <code className="font-mono">.env.local</code> để chạy 4 AI Agents chấm bài thật.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Đề bài</CardTitle>
          <CardDescription className="text-sm text-[var(--ink-primary)]">
            {promptText}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Bài viết học sinh đã nộp
          </p>
          <div className="font-essay whitespace-pre-wrap rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-4 text-sm leading-relaxed text-[var(--ink-primary)]">
            {essayText}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
