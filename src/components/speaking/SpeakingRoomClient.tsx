"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  RotateCcw,
  Send,
  Square,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SpeakingPart } from "@/lib/speaking/speaking-schema";

interface SpeakingRoomClientProps {
  slug: string;
  part: SpeakingPart;
  title: string;
  promptText: string;
  cueCardBullets: string[];
  prepSeconds: number;
  maxRecordSeconds: number;
  initialStudentName?: string;
}

export function SpeakingRoomClient({
  slug,
  part,
  title,
  promptText,
  cueCardBullets,
  prepSeconds,
  maxRecordSeconds,
  initialStudentName = "",
}: SpeakingRoomClientProps) {
  const [studentName, setStudentName] = useState(initialStudentName);
  const [prepLeft, setPrepLeft] = useState(prepSeconds);
  const [prepRunning, setPrepRunning] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioFilename, setAudioFilename] = useState("recording.webm");
  const [micError, setMicError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    status: string;
    messageVi: string;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Prep countdown timer
  useEffect(() => {
    if (!prepRunning || prepLeft <= 0) return;
    const t = window.setInterval(() => {
      setPrepLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [prepRunning, prepLeft]);

  // Recording duration timer (auto-stops at maxRecordSeconds)
  useEffect(() => {
    if (!isRecording) return;
    const t = window.setInterval(() => {
      setRecordSeconds((prev) => {
        if (prev + 1 >= maxRecordSeconds) {
          stopRecording();
          return maxRecordSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording, maxRecordSeconds]);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    };
  }, [audioPreviewUrl]);

  async function startRecording() {
    setMicError(null);
    setSubmitError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
            ? "audio/mp4"
            : "";

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioPreviewUrl(url);
        setAudioFilename(mime.includes("mp4") ? "speaking.m4a" : "speaking.webm");
        stream.getTracks().forEach((tr) => tr.stop());
      };

      mediaRecorderRef.current = recorder;
      setRecordSeconds(0);
      setAudioBlob(null);
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      setAudioPreviewUrl(null);

      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError(
        "Không truy cập được Micro. Bạn hãy cấp quyền Micro cho trình duyệt hoặc tải file ghi âm sẵn (.mp3 / .m4a / .wav) ở nút bên dưới."
      );
    }
  }

  function stopRecording() {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMicError(null);
    setSubmitError(null);
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioBlob(file);
    setAudioFilename(file.name);
    setAudioPreviewUrl(URL.createObjectURL(file));
    e.target.value = "";
  }

  async function handleSubmit() {
    if (!audioBlob) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, audioFilename);
      formData.append("durationSeconds", String(recordSeconds || 60));
      if (studentName.trim()) {
        formData.append("studentName", studentName.trim());
      }

      const res = await fetch(
        `/api/speaking/${encodeURIComponent(slug)}/submit`,
        {
          method: "POST",
          body: formData,
        }
      );
      const json = (await res.json()) as {
        ok: boolean;
        data?: { status: string; messageVi: string };
        error?: { messageVi?: string };
      };

      if (!res.ok || !json.ok || !json.data) {
        setSubmitError(
          json.error?.messageVi || "Không thể nộp bài thu âm lúc này."
        );
        return;
      }

      setSubmittedResult(json.data);
    } catch {
      setSubmitError("Lỗi kết nối khi gửi bản thu âm. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedResult) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-4 text-xl font-bold text-[var(--ink-primary)]">
            Đã nộp bài IELTS Speaking thành công!
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-secondary)]">
            {submittedResult.messageVi}
          </p>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Điểm Band chính thức sẽ hiển thị trên Cổng Học sinh ngay sau khi Giáo viên duyệt bài.
          </p>
          <Link
            href="/student/dashboard"
            className="cg-pressable mt-6 inline-flex min-h-[42px] items-center rounded-md bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)]"
          >
            Về Cổng Học sinh
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cue Card / Prompt Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="emerald">
              {part === "PART_1"
                ? "IELTS Speaking Part 1"
                : part === "PART_3"
                  ? "IELTS Speaking Part 3"
                  : "IELTS Speaking Part 2 — Cue Card"}
            </Badge>
            {prepSeconds > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPrepRunning((p) => !p)}
              >
                <Clock className="h-3.5 w-3.5" />
                {prepRunning
                  ? `Đang chuẩn bị: ${prepLeft}s`
                  : `Bấm giờ chuẩn bị (${prepLeft}s)`}
              </Button>
            )}
          </div>
          <CardTitle className="pt-2 text-xl">{title}</CardTitle>
          <CardDescription className="whitespace-pre-wrap pt-1 text-sm leading-relaxed text-[var(--ink-primary)]">
            {promptText}
          </CardDescription>
        </CardHeader>

        {cueCardBullets.length > 0 && (
          <CardContent className="pt-0">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                You should say:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--ink-primary)]">
                {cueCardBullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Recorder Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Thu âm câu trả lời</CardTitle>
          <CardDescription>
            Thời lượng tối đa {maxRecordSeconds} giây. Bạn có thể nghe lại bản thu trước khi nộp.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!initialStudentName && (
            <div>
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

          {/* Primary Mic Control */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-6 text-center">
            <p className="tabular-score text-3xl font-bold text-[var(--ink-primary)]">
              {String(Math.floor(recordSeconds / 60)).padStart(2, "0")}:
              {String(recordSeconds % 60).padStart(2, "0")}
              <span className="text-sm font-normal text-[var(--ink-muted)]">
                {" "}
                / {String(Math.floor(maxRecordSeconds / 60)).padStart(2, "0")}:
                {String(maxRecordSeconds % 60).padStart(2, "0")}
              </span>
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {!isRecording ? (
                <Button type="button" onClick={startRecording}>
                  <Mic className="h-4 w-4" />
                  {audioBlob ? "Thu âm lại" : "Bắt đầu thu âm"}
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={stopRecording}
                  className="bg-rose-600 text-white hover:bg-rose-700"
                >
                  <Square className="h-4 w-4" />
                  Dừng thu âm
                </Button>
              )}

              <label className="cg-pressable inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]">
                <Upload className="h-3.5 w-3.5" />
                Tải file ghi âm (.mp3/.m4a)
                <input
                  type="file"
                  accept="audio/webm,audio/mp4,audio/mpeg,audio/wav,audio/ogg,.mp3,.m4a,.wav,.webm,.ogg"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {isRecording && (
              <p className="mt-3 text-xs font-semibold text-rose-600">
                ● Đang ghi âm — hãy nói to, rõ ràng vào micro...
              </p>
            )}
          </div>

          {micError && (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950">
              {micError}
            </p>
          )}

          {audioPreviewUrl && (
            <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-950">
                  Bản thu sẵn sàng nộp ({audioFilename})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAudioBlob(null);
                    setAudioPreviewUrl(null);
                    setRecordSeconds(0);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Xóa bản thu
                </button>
              </div>
              <audio controls src={audioPreviewUrl} className="w-full" />
            </div>
          )}

          {submitError && (
            <p className="text-xs font-medium text-red-600">{submitError}</p>
          )}

          <Button
            type="button"
            disabled={!audioBlob || isRecording || submitting}
            onClick={handleSubmit}
            className="w-full"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {submitting
              ? "Đang gửi bản thu & AI phân tích 4 tiêu chí..."
              : "Nộp bài IELTS Speaking"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
