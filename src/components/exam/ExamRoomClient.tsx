"use client";

import {
  useEffect,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Send,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ExamRoomClientProps {
  slug: string;
  studentName: string;
  assignment: {
    id: string;
    title: string;
    taskType: "TASK_1" | "TASK_2";
    promptText: string;
    timeLimitMinutes: number;
    strictMode: boolean;
  };
}

export function ExamRoomClient({
  slug,
  studentName,
  assignment,
}: ExamRoomClientProps) {
  const [examToken, setExamToken] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(
    assignment.timeLimitMinutes * 60
  );
  const [activeTab, setActiveTab] = useState<"type" | "ocr">("type");
  const [essayText, setEssayText] = useState("");
  const [pasteAttemptsBlocked, setPasteAttemptsBlocked] = useState(0);
  const [tabSwitchesCount, setTabSwitchesCount] = useState(0);
  const [pasteWarning, setPasteWarning] = useState(false);

  // OCR state
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrMessage, setOcrMessage] = useState<string | null>(null);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    status: string;
    wordCount: number;
    overallBand: number | null;
  } | null>(null);

  const wordCount = essayText.trim()
    ? essayText.trim().split(/\s+/).filter(Boolean).length
    : 0;

  // Track tab switches once exam starts
  useEffect(() => {
    if (!examToken || submittedResult) return;

    function handleVisibilityChange() {
      if (document.hidden) {
        setTabSwitchesCount((c) => c + 1);
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [examToken, submittedResult]);

  // Countdown timer once exam starts + auto-submit on timeout
  useEffect(() => {
    if (!examToken || submittedResult) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [examToken, submittedResult]);

  useEffect(() => {
    if (
      examToken &&
      !submittedResult &&
      !submitting &&
      secondsLeft === 0 &&
      essayText.trim().length >= 20
    ) {
      void handleSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, examToken, submittedResult]);

  async function handleStartExam() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch(`/api/exam/${slug}/start`, { method: "POST" });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error?.messageVi || "Không thể bắt đầu phiên thi.");
        return;
      }
      setExamToken(json.data.examToken);
      setSecondsLeft((json.data.timeLimitMinutes ?? assignment.timeLimitMinutes) * 60);
    } catch {
      setError("Lỗi kết nối khi bắt đầu bài thi.");
    } finally {
      setStarting(false);
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    if (assignment.strictMode) {
      e.preventDefault();
      setPasteAttemptsBlocked((c) => c + 1);
      setPasteWarning(true);
      setTimeout(() => setPasteWarning(false), 3000);
    }
  }

  async function handleOcrUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    setOcrMessage(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/exam/${slug}/ocr`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error?.messageVi || "Không thể đọc ảnh bài viết.");
        return;
      }
      setEssayText((prev) =>
        prev ? `${prev}\n\n${json.data.text}` : json.data.text
      );
      setOcrMessage("Đã nhận diện chữ viết tay và chuyển vào khung bài làm!");
      setActiveTab("type");
    } catch {
      setError("Lỗi kết nối khi tải ảnh OCR.");
    } finally {
      setOcrLoading(false);
    }
  }

  async function handleSubmit() {
    if (!examToken) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/exam/${slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examToken,
          essayText,
          pasteAttemptsBlocked,
          tabSwitchesCount,
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error?.messageVi || "Không thể nộp bài.");
        return;
      }
      setSubmittedResult({
        status: json.data.status,
        wordCount: json.data.wordCount,
        overallBand: json.data.overallBand,
      });
    } catch {
      setError("Lỗi kết nối khi nộp bài. Hãy bấm Nộp bài lại.");
    } finally {
      setSubmitting(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  if (submittedResult) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="space-y-4 py-10 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
            Đã nộp bài thành công!
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            Số từ: <strong>{submittedResult.wordCount} từ</strong> • Trạng thái:{" "}
            <strong>
              Đã ghi nhận bài làm — đang chuyển tới Giáo viên chấm &amp; nhận xét
            </strong>
          </p>
          <div className="pt-2">
            <Link
              href="/student/dashboard"
              className="cg-pressable inline-flex min-h-[44px] items-center rounded-md bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)]"
            >
              Về Cổng Học sinh
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Exam Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="default">
              {assignment.taskType === "TASK_1" ? "Writing Task 1" : "Writing Task 2"}
            </Badge>
            {assignment.strictMode && (
              <Badge variant="secondary">Strict Mode (Chặn Paste)</Badge>
            )}
          </div>
          <h1 className="mt-2 text-xl font-bold text-[var(--ink-primary)]">
            {assignment.title}
          </h1>
          <p className="text-xs text-[var(--ink-muted)]">
            Thí sinh: <strong>{studentName}</strong>
          </p>
        </div>

        {examToken && (
          <div className="flex items-center gap-3">
            <Badge variant={secondsLeft < 300 ? "grammar" : "secondary"}>
              <Clock className="h-3.5 w-3.5" />
              {mm}:{ss}
            </Badge>
            <Badge variant="secondary">{wordCount} từ</Badge>
            {tabSwitchesCount > 0 && (
              <Badge variant="secondary">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                Chuyển tab: {tabSwitchesCount}
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Prompt Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Đề bài IELTS Writing</CardTitle>
        </CardHeader>
        <CardContent className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-primary)]">
          {assignment.promptText}
        </CardContent>
      </Card>

      {!examToken ? (
        <Card>
          <CardContent className="space-y-4 py-8 text-center">
            <p className="text-sm text-[var(--ink-secondary)]">
              Thời gian làm bài: <strong>{assignment.timeLimitMinutes} phút</strong>.
              Hệ thống sẽ khóa kiểm tra chính tả, chặn dán văn bản (Strict Mode) và ghi nhận thời gian thực từ máy chủ.
            </p>
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <Button onClick={handleStartExam} disabled={starting} size="lg">
              {starting && <Loader2 className="h-4 w-4 animate-spin" />}
              Bắt đầu làm bài ngay
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={activeTab === "type" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("type")}
              >
                <FileText className="h-4 w-4" />
                Gõ bài trực tiếp
              </Button>
              <Button
                type="button"
                variant={activeTab === "ocr" ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab("ocr")}
              >
                <Camera className="h-4 w-4" />
                Chụp ảnh bài viết tay (OCR)
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {pasteWarning && (
              <div className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Chế độ thi nghiêm ngặt đã chặn thao tác Dán (Paste). Số lần thử: {pasteAttemptsBlocked}.
              </div>
            )}

            {ocrMessage && (
              <div className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                {ocrMessage}
              </div>
            )}

            {activeTab === "ocr" ? (
              <div className="rounded-lg border-2 border-dashed border-[var(--border-hairline)] p-8 text-center">
                <Camera className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
                <p className="mt-2 text-sm font-medium text-[var(--ink-primary)]">
                  Tải lên hoặc chụp ảnh bài viết tay (PNG, JPEG, WebP ≤ 5MB)
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Hệ thống nhận diện chữ viết sẽ giữ nguyên bài gốc (không sửa lỗi ngữ pháp) để giáo viên chấm trung thực.
                </p>
                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-[var(--brand-on-primary)]">
                  {ocrLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  {ocrLoading ? "Đang đọc chữ viết tay..." : "Chọn ảnh bài viết"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleOcrUpload}
                    disabled={ocrLoading}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <textarea
                rows={16}
                value={essayText}
                onChange={(e) => setEssayText(e.target.value)}
                onPaste={handlePaste}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                data-gramm="false"
                data-gramm_editor="false"
                data-enable-grammarly="false"
                placeholder="Bắt đầu viết bài IELTS Writing của em tại đây..."
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 font-serif text-base leading-relaxed text-[var(--ink-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
              />
            )}

            {error && <p className="text-sm font-medium text-red-600">{error}</p>}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[var(--ink-muted)]">
                Khuyến nghị: {assignment.taskType === "TASK_1" ? "≥ 150 từ" : "≥ 250 từ"} • Hiện tại: <strong>{wordCount} từ</strong>
              </span>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || essayText.trim().length < 20}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Nộp bài thi
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
