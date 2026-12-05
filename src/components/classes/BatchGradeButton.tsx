"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface BatchGradeItem {
  submissionId: string;
  studentName: string;
  taskType: "TASK_1" | "TASK_2";
  promptText: string;
  essayText: string;
}

interface BatchGradeButtonProps {
  pendingItems: BatchGradeItem[];
  aiConfigured: boolean;
  onItemGraded: (submissionId: string, overallBand: number) => void;
}

export function BatchGradeButton({
  pendingItems,
  aiConfigured,
  onItemGraded,
}: BatchGradeButtonProps) {
  const [running, setRunning] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentStudent, setCurrentStudent] = useState<string>("");
  const [totalCount, setTotalCount] = useState(0);
  const [successCount, setSuccessCount] = useState(0);
  const [failCount, setFailCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [stopReason, setStopReason] = useState<string | null>(null);

  if (pendingItems.length === 0 && !running && !notice) {
    return null;
  }

  async function handleStartBatch() {
    if (running || pendingItems.length === 0) return;

    const queue = [...pendingItems];
    setRunning(true);
    setTotalCount(queue.length);
    setCurrentIndex(0);
    setSuccessCount(0);
    setFailCount(0);
    setNotice(null);
    setStopReason(null);

    let okCount = 0;
    let errCount = 0;

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i]!;
      setCurrentIndex(i + 1);
      setCurrentStudent(item.studentName);

      try {
        const res = await fetch("/api/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            submissionId: item.submissionId,
            taskType: item.taskType,
            promptText: item.promptText,
            essayText: item.essayText,
            studentName: item.studentName,
          }),
        });

        const json = (await res.json()) as {
          ok: boolean;
          data?: { grading?: { overallBand?: number } };
          error?: { code?: string; messageVi?: string };
        };

        if (!res.ok || !json.ok) {
          errCount += 1;
          setFailCount(errCount);

          if (res.status === 402 || json.error?.code === "INSUFFICIENT_CREDITS") {
            setStopReason(
              `Đã hết lượt chấm AI — dừng an toàn (còn ${queue.length - i} bài chưa chấm).`
            );
            break;
          }
          if (res.status === 503 || json.error?.code === "SERVICE_UNAVAILABLE") {
            setStopReason(
              json.error?.messageVi ||
                "Hệ thống AI chưa sẵn sàng — dừng an toàn (lượt chấm chưa bị trừ)."
            );
            break;
          }
          continue;
        }

        okCount += 1;
        setSuccessCount(okCount);
        const band = json.data?.grading?.overallBand ?? 6.0;
        onItemGraded(item.submissionId, band);
      } catch {
        errCount += 1;
        setFailCount(errCount);
      }
    }

    setRunning(false);
    setNotice(
      `Hoàn tất chấm hàng loạt: ${okCount} bài thành công${
        errCount > 0 ? `, ${errCount} bài chưa chấm được` : ""
      }.`
    );
  }

  const progressPercent =
    totalCount > 0 ? Math.round((currentIndex / totalCount) * 100) : 0;

  return (
    <div className="rounded-xl border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)]/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-bold text-[var(--brand-accent-ink)]">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            {pendingItems.length > 0
              ? `Có ${pendingItems.length} bài nộp đang chờ AI chấm nháp`
              : "Tất cả bài nộp trong lớp đã được AI chấm nháp"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Chấm hàng loạt áp dụng đúng Teacher Style Note của bạn (tốn 1 lượt/bài, dừng an toàn nếu hết lượt).
          </p>
        </div>

        {pendingItems.length > 0 && (
          <Button
            type="button"
            size="sm"
            disabled={running || !aiConfigured}
            onClick={handleStartBatch}
          >
            {running ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {running
              ? `Đang chấm ${currentIndex}/${totalCount}...`
              : `Chấm nháp AI hàng loạt (${pendingItems.length} bài)`}
          </Button>
        )}
      </div>

      {!aiConfigured && pendingItems.length > 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-900">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          Cần cấu hình <code className="font-mono">GOOGLE_GENERATIVE_AI_API_KEY</code> hoặc{" "}
          <code className="font-mono">OPENAI_API_KEY</code> trên Vercel/local để chạy chấm hàng loạt.
        </p>
      )}

      {running && (
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-primary)]">
            <span>
              Đang chấm bài {currentIndex}/{totalCount}:{" "}
              <strong>{currentStudent}</strong>
            </span>
            <span className="tabular-score">{progressPercent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/80">
            <div
              className="h-full bg-[var(--brand-accent)] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {stopReason && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-amber-900">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          {stopReason}
        </p>
      )}

      {notice && !running && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          {notice} ({successCount} đã xong{failCount > 0 ? `, ${failCount} lỗi` : ""})
        </p>
      )}
    </div>
  );
}
