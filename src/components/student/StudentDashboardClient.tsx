"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  KeyRound,
  Loader2,
  LogOut,
  TrendingUp,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface StudentAssignmentItem {
  id: string;
  title: string;
  task_type: string;
  share_slug: string;
  time_limit_minutes: number;
  status: "NOT_SUBMITTED" | "SUBMITTED" | "GRADED";
  overall_band: number | null;
  public_report_slug: string | null;
}

export interface StudentSubmissionItem {
  id: string;
  assignment_title: string;
  word_count: number;
  overall_band: number | null;
  status: string;
  public_report_slug: string;
  created_at: string;
}

export interface StudentSkillQuizItem {
  id: string;
  skill: "READING" | "LISTENING";
  title: string;
  share_slug: string;
  time_limit_minutes: number;
  latest_band: number | null;
  latest_correct: number | null;
  latest_total: number | null;
}

export interface StudentSpeakingTaskItem {
  id: string;
  part: string;
  title: string;
  share_slug: string;
  max_record_seconds: number;
  status: "NOT_SUBMITTED" | "SUBMITTED" | "GRADED";
  overall_band: number | null;
}

interface StudentDashboardClientProps {
  studentName: string;
  username: string;
  className: string;
  targetBand: number | null;
  mustChangePassword: boolean;
  assignments: StudentAssignmentItem[];
  submissions: StudentSubmissionItem[];
  skillQuizzes?: StudentSkillQuizItem[];
  speakingTasks?: StudentSpeakingTaskItem[];
}

export function StudentDashboardClient({
  studentName,
  username,
  className,
  targetBand,
  mustChangePassword,
  assignments,
  submissions,
  skillQuizzes = [],
  speakingTasks = [],
}: StudentDashboardClientProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);
  const [pwMessage, setPwMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const gradedSubmissions = submissions.filter((s) => s.overall_band != null);

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwMessage(null);
    if (newPassword.length < 8) {
      setPwMessage({ type: "err", text: "Mật khẩu mới cần tối thiểu 8 ký tự." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMessage({ type: "err", text: "Mật khẩu nhập lại chưa khớp." });
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setPwMessage({ type: "err", text: "Chưa cấu hình kết nối Supabase." });
      return;
    }

    setChangingPw(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setPwMessage({
          type: "err",
          text: "Không thể đổi mật khẩu lúc này. Vui lòng thử lại.",
        });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPwMessage({ type: "ok", text: "Đã cập nhật mật khẩu mới thành công!" });
    } finally {
      setChangingPw(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Xin chào, {studentName}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Lớp: <strong>{className}</strong> • Tài khoản:{" "}
            <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs">
              {username}
            </code>
            {targetBand != null ? ` • Mục tiêu: Band ${targetBand}` : ""}
          </p>
        </div>

        <form action="/api/auth/signout" method="POST">
          <button
            type="submit"
            className="cg-pressable inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <LogOut className="h-4 w-4" />
            Đăng xuất
          </button>
        </form>
      </div>

      {mustChangePassword && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          Đây là lần đăng nhập bằng mật khẩu tạm do giáo viên cấp. Em hãy đổi mật khẩu cá nhân ở mục bên dưới để bảo mật tài khoản nhé!
        </div>
      )}

      {/* Assigned Exams */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Đề Writing được giao ({assignments.length})
        </h2>
        {assignments.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-[var(--ink-muted)]">
              Hiện chưa có đề Writing nào đang mở cho lớp của em.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {assignments.map((item) => (
              <Card key={item.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">
                      {item.task_type === "TASK_1" ? "Task 1" : "Task 2"} •{" "}
                      {item.time_limit_minutes} phút
                    </Badge>
                    {item.status === "GRADED" ? (
                      <Badge variant="emerald">
                        Đã có điểm: {item.overall_band?.toFixed(1)}
                      </Badge>
                    ) : item.status === "SUBMITTED" ? (
                      <Badge variant="secondary">Đã nộp</Badge>
                    ) : (
                      <Badge variant="default">Chưa nộp</Badge>
                    )}
                  </div>
                  <CardTitle className="pt-2 text-base">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  {item.status === "NOT_SUBMITTED" ? (
                    <Link
                      href={`/exam/${item.share_slug}`}
                      className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
                    >
                      Vào phòng thi
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : item.public_report_slug ? (
                    <Link
                      href={`/report/${item.public_report_slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)] underline underline-offset-4"
                    >
                      <BookOpenCheck className="h-4 w-4" />
                      Xem phiếu điểm &amp; bài chữa
                    </Link>
                  ) : (
                    <span className="text-xs text-[var(--ink-muted)]">
                      Bài đã nộp — chờ giáo viên duyệt điểm.
                    </span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Band Progression + Change Password */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4" />
              Biểu đồ tiến bộ Band IELTS cá nhân
            </CardTitle>
            <CardDescription>
              Tổng hợp điểm Band từ các bài đã được chấm trong lớp.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {gradedSubmissions.length === 0 ? (
              <p className="py-6 text-sm text-[var(--ink-muted)]">
                Chưa có bài chấm hoàn chỉnh để vẽ biểu đồ Band.
              </p>
            ) : (
              <div className="space-y-3">
                {gradedSubmissions.slice(0, 8).map((sub) => {
                  const pct = Math.min(100, Math.round(((sub.overall_band ?? 0) / 9) * 100));
                  return (
                    <div key={sub.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-medium text-[var(--ink-primary)]">
                          {sub.assignment_title}
                        </span>
                        <span className="tabular-score font-bold text-[var(--ink-primary)]">
                          Band {sub.overall_band?.toFixed(1)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--brand-primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4" />
              Đổi mật khẩu cá nhân
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Mật khẩu mới (tối thiểu 8 ký tự)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                />
              </div>
              {pwMessage && (
                <p
                  className={`text-xs font-medium ${
                    pwMessage.type === "ok" ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {pwMessage.text}
                </p>
              )}
              <Button type="submit" disabled={changingPw} className="w-full">
                {changingPw && <Loader2 className="h-4 w-4 animate-spin" />}
                Cập nhật mật khẩu
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* IELTS Reading & Listening Quizzes assigned to student's class */}
      {skillQuizzes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpenCheck className="h-4 w-4 text-[var(--brand-accent-ink)]" />
              Bài luyện IELTS Reading &amp; Listening ({skillQuizzes.length})
            </CardTitle>
            <CardDescription>
              Làm bài kiểu thi máy và nhận ngay Band điểm + giải thích chi tiết sau khi nộp.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {skillQuizzes.map((qz) => (
              <div
                key={qz.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">
                      {qz.skill === "LISTENING" ? "Listening" : "Reading"}
                    </Badge>
                    <span className="font-semibold text-sm text-[var(--ink-primary)]">
                      {qz.title}
                    </span>
                    {qz.latest_band != null && (
                      <Badge variant="emerald">
                        Band {qz.latest_band.toFixed(1)} ({qz.latest_correct}/{qz.latest_total})
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Thời gian: {qz.time_limit_minutes} phút
                  </p>
                </div>

                <Link
                  href={`/quiz/${qz.share_slug}`}
                  className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-4 text-xs font-semibold text-[var(--brand-on-primary)]"
                >
                  {qz.latest_band != null ? "Làm lại bài" : "Bắt đầu làm bài"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* IELTS Speaking Tasks assigned to student's class */}
      {speakingTasks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpenCheck className="h-4 w-4 text-[var(--brand-accent-ink)]" />
              Bài luyện IELTS Speaking ({speakingTasks.length})
            </CardTitle>
            <CardDescription>
              Thu âm trực tiếp trên điện thoại/máy tính — điểm Band hiển thị sau khi Giáo viên duyệt.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {speakingTasks.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{t.part.replace("_", " ")}</Badge>
                    <span className="font-semibold text-sm text-[var(--ink-primary)]">
                      {t.title}
                    </span>
                    {t.status === "GRADED" && t.overall_band != null ? (
                      <Badge variant="emerald">
                        Band {t.overall_band.toFixed(1)}
                      </Badge>
                    ) : t.status === "SUBMITTED" ? (
                      <Badge variant="vocab">Đã nộp · Chờ GV duyệt</Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Thu âm tối đa {t.max_record_seconds} giây
                  </p>
                </div>

                <Link
                  href={`/speak/${t.share_slug}`}
                  className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-4 text-xs font-semibold text-[var(--brand-on-primary)]"
                >
                  {t.status === "NOT_SUBMITTED" ? "Thu âm ngay" : "Thu âm lại"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
