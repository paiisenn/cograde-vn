"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  TrendingUp,
} from "lucide-react";
import type {
  ClassAnalyticsSummary,
  DashboardAssignmentRow,
  DashboardClassRow,
  DashboardSubmissionRow,
} from "@/lib/dashboard/analytics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { OnboardingGuideModal } from "@/components/dashboard/OnboardingGuideModal";
import { PromptBankPicker } from "@/components/assignments/PromptBankPicker";
import { cn } from "@/lib/utils";

export interface TeacherProfileData {
  email: string;
  display_name: string;
  brand_color: string;
  brand_logo_url: string | null;
  teacher_style_note?: string;
  credits_remaining: number;
  plan_tier: "free" | "class_plus" | "pro";
  payment_code: string;
}

const STYLE_NOTE_PRESETS = [
  {
    label: "Chấm chặt chuẩn IDP",
    value:
      "Chấm chặt chuẩn IDP/BC, trừ rõ lỗi chia động từ, mạo từ và lập luận thiếu ví dụ cụ thể.",
  },
  {
    label: "Khích lệ học sinh mất gốc",
    value:
      "Ưu tiên sửa 4-5 lỗi ngữ pháp cốt lõi dễ hiểu, nhận xét gửi phụ huynh nhẹ nhàng và khích lệ tiến bộ.",
  },
  {
    label: "Nâng từ vựng Band 7.5+",
    value:
      "Tập trung thay thế từ vựng phổ thông bằng collocation học thuật tự nhiên chuẩn Band 7.5+, tránh sáo rỗng.",
  },
] as const;

interface TeacherDashboardClientProps {
  initialTeacher: TeacherProfileData;
  initialClasses: DashboardClassRow[];
  initialAssignments: DashboardAssignmentRow[];
  initialSubmissions: DashboardSubmissionRow[];
  initialAnalytics: ClassAnalyticsSummary[];
  dbConnected: boolean;
}

const STATUS_BADGE: Record<
  DashboardSubmissionRow["status"],
  { label: string; variant: "default" | "vocab" | "coherence" | "praise" }
> = {
  STARTED: { label: "Đang làm bài", variant: "coherence" },
  SUBMITTED: { label: "Chờ chấm", variant: "vocab" },
  AI_GRADED: { label: "Chờ duyệt 30s", variant: "coherence" },
  TEACHER_APPROVED: { label: "Đã xuất báo cáo", variant: "praise" },
};

export function TeacherDashboardClient({
  initialTeacher,
  initialClasses,
  initialAssignments,
  initialSubmissions,
  initialAnalytics,
}: TeacherDashboardClientProps) {
  const [teacher, setTeacher] = useState(initialTeacher);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [submissions] = useState(initialSubmissions);

  // White-label brand & AI Style Note editor state
  const [brandName, setBrandName] = useState(initialTeacher.display_name);
  const [brandColor, setBrandColor] = useState(initialTeacher.brand_color);
  const [styleNote, setStyleNote] = useState(
    initialTeacher.teacher_style_note ?? ""
  );
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandMessage, setBrandMessage] = useState<string | null>(null);

  // Create assignment form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState("");
  const [taskType, setTaskType] = useState<"TASK_1" | "TASK_2">("TASK_2");
  const [promptText, setPromptText] = useState("");
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClasses[0]?.id ?? ""
  );
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(40);
  const [strictMode, setStrictMode] = useState(true);
  const [creatingAssignment, setCreatingAssignment] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);

  // Copy slug feedback
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Selected class for analytics
  const [analyticsClassId, setAnalyticsClassId] = useState<string>(
    initialAnalytics[0]?.classId ?? ""
  );

  const activeClassesCount = initialClasses.filter((c) => !c.is_archived).length;
  const pendingSubmissions = submissions.filter(
    (s) => s.status === "AI_GRADED" || s.status === "SUBMITTED"
  );
  const latestPendingSubmission = pendingSubmissions[0] ?? null;
  const activeAnalytics =
    initialAnalytics.find((a) => a.classId === analyticsClassId) ??
    initialAnalytics[0] ??
    null;

  async function handleSaveBrand(e: FormEvent) {
    e.preventDefault();
    setSavingBrand(true);
    setBrandMessage(null);
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: brandName.trim(),
          brandColor: brandColor.trim(),
          teacherStyleNote: styleNote.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: {
          display_name: string;
          brand_color: string;
          teacher_style_note?: string;
          migrationPending?: boolean;
        };
        error?: { messageVi?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setBrandMessage(
          json.error?.messageVi || "Không thể lưu cấu hình thương hiệu."
        );
        return;
      }
      setTeacher((prev) => ({
        ...prev,
        display_name: json.data!.display_name,
        brand_color: json.data!.brand_color,
        teacher_style_note: json.data!.teacher_style_note ?? styleNote.trim(),
      }));
      setBrandMessage(
        json.data.migrationPending
          ? "Đã lưu thương hiệu. Hãy chạy migration 002_v3_1_prompts_and_style.sql trên Supabase để lưu vĩnh viễn Phong cách chấm AI."
          : "Đã lưu cấu hình thương hiệu & Phong cách chấm AI."
      );
    } catch {
      setBrandMessage("Kết nối gián đoạn. Vui lòng thử lại.");
    } finally {
      setSavingBrand(false);
    }
  }

  async function handleCreateAssignment(e: FormEvent) {
    e.preventDefault();
    setAssignmentError(null);
    setCreatingAssignment(true);
    try {
      const res = await fetch("/api/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          taskType,
          promptText: promptText.trim(),
          classId: selectedClassId || null,
          timeLimitMinutes,
          strictMode,
          maxSubmissions: 60,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: DashboardAssignmentRow;
        error?: { messageVi?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setAssignmentError(
          json.error?.messageVi || "Không thể tạo đề bài mới."
        );
        return;
      }
      setAssignments((prev) => [json.data!, ...prev]);
      setTitle("");
      setPromptText("");
      setShowCreateForm(false);
    } catch {
      setAssignmentError("Kết nối gián đoạn. Vui lòng thử lại.");
    } finally {
      setCreatingAssignment(false);
    }
  }

  async function handleCopyExamLink(slug: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/exam/${slug}`);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <main
      id="main-content"
      className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8"
    >
      {/* Top Identity & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            {teacher.display_name}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {teacher.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <OnboardingGuideModal />

          <Link
            data-tour="tour-grade-btn"
            href={
              latestPendingSubmission
                ? `/dashboard/grade/${latestPendingSubmission.id}`
                : "/dashboard/grade/preview"
            }
            className="cg-pressable inline-flex min-h-[44px] items-center justify-center rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)]"
          >
            {latestPendingSubmission
              ? "Duyệt bài mới nhất (30s)"
              : "Duyệt bài 30s (Demo)"}
          </Link>
        </div>
      </div>

      {/* 3 Core KPI Cards (Credits, Class Quota V2, Pending Queue) */}
      <div className="grid gap-5 md:grid-cols-3">
        <Card data-tour="tour-credits-card">
          <CardHeader>
            <CardDescription>Lượt chấm còn lại</CardDescription>
            <CardTitle className="tabular-score text-3xl">
              {teacher.credits_remaining} lượt
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--ink-muted)]">
              Gói:{" "}
              {teacher.plan_tier === "pro"
                ? "Giáo Viên Pro"
                : teacher.plan_tier === "class_plus"
                  ? "Class Plus"
                  : "Khởi Đầu (Free)"}
            </span>
            <Link
              href="/dashboard/billing"
              className="text-xs font-semibold text-[var(--brand-accent-ink)] underline underline-offset-4"
            >
              Nạp thêm lượt
            </Link>
          </CardContent>
        </Card>

        <Card data-tour="tour-classes-card">
          <CardHeader>
            <CardDescription>Lớp học đang hoạt động</CardDescription>
            <CardTitle className="tabular-score text-3xl">
              {teacher.plan_tier === "free"
                ? `${activeClassesCount} / 2 lớp`
                : teacher.plan_tier === "class_plus"
                  ? `${activeClassesCount} / 5 lớp`
                  : `${activeClassesCount} lớp`}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--ink-muted)]">
              {teacher.plan_tier === "free"
                ? "Gói Free tối đa 2 lớp (≤ 30 HS)"
                : teacher.plan_tier === "class_plus"
                  ? "Gói Nạp Lẻ mở tối đa 5 lớp"
                  : "Gói Pro không giới hạn số lượng lớp"}
            </span>
            <Link
              href="/dashboard/classes"
              className="text-xs font-semibold text-[var(--ink-primary)] underline underline-offset-4"
            >
              Quản lý lớp
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Bài nộp chờ chấm / duyệt 30s</CardDescription>
            <CardTitle className="tabular-score text-3xl">
              {pendingSubmissions.length} bài
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--ink-muted)]">
              {pendingSubmissions.length > 0
                ? "Có bài học sinh đang chờ bạn duyệt"
                : "Hiện chưa có bài nào chờ xử lý"}
            </span>
            {latestPendingSubmission ? (
              <Link
                href={`/dashboard/grade/${latestPendingSubmission.id}`}
                className="text-xs font-semibold text-[var(--brand-accent-ink)] underline underline-offset-4"
              >
                Duyệt ngay
              </Link>
            ) : (
              <Link
                href="/dashboard/classes"
                className="text-xs font-semibold text-[var(--ink-primary)] underline underline-offset-4"
              >
                Vào lớp
              </Link>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Class & Student Progress Analytics Section (V2) */}
      <section
        aria-labelledby="analytics-heading"
        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="analytics-heading"
              className="flex items-center gap-2 text-lg font-bold text-[var(--ink-primary)]"
            >
              <TrendingUp
                className="h-5 w-5 text-[var(--brand-accent)]"
                aria-hidden="true"
              />
              Thống kê tiến bộ theo lớp và học sinh
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Tổng hợp tỷ lệ nộp bài, danh sách học sinh chưa nộp và biểu đồ
              Band điểm từng em.
            </p>
          </div>

          {initialAnalytics.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {initialAnalytics.map((cls) => (
                <button
                  key={cls.classId}
                  type="button"
                  onClick={() => setAnalyticsClassId(cls.classId)}
                  className={cn(
                    "cg-pressable min-h-[36px] rounded-md border px-3 text-xs font-semibold",
                    activeAnalytics?.classId === cls.classId
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]"
                  )}
                >
                  {cls.className}
                </button>
              ))}
            </div>
          )}
        </div>

        {!activeAnalytics ? (
          <div className="mt-5 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 text-center">
            <p className="text-sm font-medium text-[var(--ink-primary)]">
              Chưa có lớp học nào để thống kê
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Tạo lớp đầu tiên và cấp tài khoản học sinh để theo dõi tỷ lệ nộp
              bài và biểu đồ Band điểm tự động.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Class Overview Row */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <p className="text-xs text-[var(--ink-muted)]">Tỷ lệ nộp bài</p>
                <p className="tabular-score mt-1 text-2xl font-bold text-[var(--ink-primary)]">
                  {activeAnalytics.submissionRatePercent}%
                </p>
                <p className="tabular-score mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {activeAnalytics.submittedStudentsCount} /{" "}
                  {activeAnalytics.totalStudents} học sinh đã nộp
                </p>
              </div>

              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <p className="text-xs text-[var(--ink-muted)]">
                  Overall trung bình lớp
                </p>
                <p className="tabular-score mt-1 text-2xl font-bold text-[var(--brand-accent)]">
                  {activeAnalytics.averageOverall !== null
                    ? activeAnalytics.averageOverall.toFixed(1)
                    : "—"}
                </p>
              </div>

              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:col-span-2">
                <p className="text-xs text-[var(--ink-muted)]">
                  Điểm trung bình 4 tiêu chí
                </p>
                <div className="tabular-score mt-2 grid grid-cols-4 gap-2 text-center">
                  {(
                    [
                      ["TR/TA", activeAnalytics.criteriaAverages.tr],
                      ["CC", activeAnalytics.criteriaAverages.cc],
                      ["LR", activeAnalytics.criteriaAverages.lr],
                      ["GRA", activeAnalytics.criteriaAverages.gra],
                    ] as const
                  ).map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5"
                    >
                      <p className="text-[10px] text-[var(--ink-muted)]">
                        {label}
                      </p>
                      <p className="text-sm font-bold text-[var(--ink-primary)]">
                        {value !== null ? value.toFixed(1) : "—"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Unsubmitted Students Warning */}
            {activeAnalytics.unsubmittedStudents.length > 0 && (
              <div className="rounded-md border border-[var(--hl-vocab-border)] bg-[var(--hl-vocab-bg)] p-4">
                <p className="text-xs font-semibold text-[var(--hl-vocab-ink)]">
                  Học sinh chưa nộp bài ({activeAnalytics.unsubmittedStudents.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {activeAnalytics.unsubmittedStudents.map((st) => (
                    <Badge key={st.id} variant="vocab">
                      {st.fullName} ({st.username})
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Per-Student Band Progression */}
            {activeAnalytics.studentProgress.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--ink-muted)]">
                      <th className="py-2.5 pr-4 font-semibold">Học sinh</th>
                      <th className="py-2.5 pr-4 font-semibold">Số bài</th>
                      <th className="py-2.5 pr-4 font-semibold">Band gần nhất</th>
                      <th className="py-2.5 pr-4 font-semibold">Tiến bộ</th>
                      <th className="py-2.5 font-semibold">Biểu đồ tiến bộ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {activeAnalytics.studentProgress.map((st) => (
                      <tr key={st.studentId}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-[var(--ink-primary)]">
                            {st.fullName}
                          </p>
                          <p className="text-xs text-[var(--ink-muted)]">
                            {st.username}
                          </p>
                        </td>
                        <td className="tabular-score py-3 pr-4 text-xs font-medium text-[var(--ink-secondary)]">
                          {st.submissionsCount}
                        </td>
                        <td className="tabular-score py-3 pr-4 font-bold text-[var(--ink-primary)]">
                          {st.latestBand !== null ? st.latestBand.toFixed(1) : "—"}
                        </td>
                        <td className="tabular-score py-3 pr-4 text-xs font-semibold">
                          {st.trendDelta !== null ? (
                            <span
                              className={
                                st.trendDelta >= 0
                                  ? "text-[var(--brand-accent-ink)]"
                                  : "text-[var(--danger-bg)]"
                              }
                            >
                              {st.trendDelta >= 0 ? `+${st.trendDelta}` : st.trendDelta}
                            </span>
                          ) : (
                            <span className="text-[var(--ink-muted)]">—</span>
                          )}
                        </td>
                        <td className="py-3">
                          <div className="flex items-end gap-1.5">
                            {st.timeline.length === 0 ? (
                              <span className="text-xs text-[var(--ink-muted)]">
                                Chưa có điểm
                              </span>
                            ) : (
                              st.timeline.slice(-6).map((pt) => {
                                const heightPx = Math.max(
                                  10,
                                  Math.round((pt.overallBand / 9) * 32)
                                );
                                return (
                                  <div
                                    key={pt.submissionId}
                                    title={`${pt.dateVi}: Band ${pt.overallBand.toFixed(1)} (${pt.assignmentTitle})`}
                                    className="flex flex-col items-center gap-0.5"
                                  >
                                    <span className="tabular-score text-[10px] font-semibold text-[var(--ink-secondary)]">
                                      {pt.overallBand.toFixed(1)}
                                    </span>
                                    <div
                                      style={{ height: `${heightPx}px` }}
                                      className="w-5 rounded-t-sm bg-[var(--brand-accent)]"
                                    />
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Assignments + White-Label Brand Config */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Assignments Panel (8 cols) */}
        <section
          aria-labelledby="assignments-heading"
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="assignments-heading"
                className="text-lg font-bold text-[var(--ink-primary)]"
              >
                Đề bài đang giao ({assignments.length})
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Copy đường dẫn phòng thi gửi trực tiếp vào nhóm Zalo lớp.
              </p>
            </div>
            <Button
              data-tour="tour-assignments-section"
              size="sm"
              onClick={() => setShowCreateForm((prev) => !prev)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {showCreateForm ? "Đóng form" : "Tạo đề bài mới"}
            </Button>
          </div>

          {showCreateForm && (
            <form
              onSubmit={handleCreateAssignment}
              className="mt-5 space-y-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
            >
              <PromptBankPicker
                onSelectPrompt={(picked) => {
                  setTitle(picked.title);
                  setTaskType(picked.taskType);
                  setPromptText(picked.promptText);
                  setTimeLimitMinutes(picked.recommendedMinutes);
                }}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="assign-title"
                    className="block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Tiêu đề đề bài
                  </label>
                  <input
                    id="assign-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="VD: Homework Tuần 3 — Environment"
                    className="mt-1 block min-h-[40px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="assign-task"
                    className="block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Loại bài & Lớp giao
                  </label>
                  <div className="mt-1 flex gap-2">
                    <select
                      id="assign-task"
                      value={taskType}
                      onChange={(e) =>
                        setTaskType(e.target.value as "TASK_1" | "TASK_2")
                      }
                      className="min-h-[40px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-sm"
                    >
                      <option value="TASK_2">Task 2</option>
                      <option value="TASK_1">Task 1</option>
                    </select>
                    <select
                      aria-label="Chọn lớp học"
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                      className="min-h-[40px] flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-sm"
                    >
                      <option value="">Chung (chưa gán lớp)</option>
                      {initialClasses.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="assign-prompt"
                  className="block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Nội dung đề bài IELTS
                </label>
                <textarea
                  id="assign-prompt"
                  rows={3}
                  required
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder="Nhập đầy đủ đề bài IELTS Writing..."
                  className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                    <span>Thời gian (phút)</span>
                    <input
                      type="number"
                      min={10}
                      max={120}
                      value={timeLimitMinutes}
                      onChange={(e) =>
                        setTimeLimitMinutes(Number(e.target.value) || 40)
                      }
                      className="tabular-score w-16 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1"
                    />
                  </label>

                  <label className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                    <input
                      type="checkbox"
                      checked={strictMode}
                      onChange={(e) => setStrictMode(e.target.checked)}
                    />
                    Khóa Copy-Paste & Grammarly
                  </label>
                </div>

                <Button type="submit" size="sm" disabled={creatingAssignment}>
                  {creatingAssignment && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
                  Tạo đề và lấy link phòng thi
                </Button>
              </div>

              {assignmentError && (
                <p role="alert" className="text-xs font-medium text-[var(--danger-bg)]">
                  {assignmentError}
                </p>
              )}
            </form>
          )}

          <div className="mt-5 space-y-3">
            {assignments.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">
                Chưa có đề bài nào. Bấm &ldquo;Tạo đề bài mới&rdquo; để sinh link
                phòng thi `/exam/[slug]`.
              </p>
            ) : (
              assignments.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">
                        {item.task_type === "TASK_1" ? "Task 1" : "Task 2"}
                      </Badge>
                      <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                        {item.title}
                      </p>
                    </div>
                    <p className="tabular-score mt-1 text-xs text-[var(--ink-muted)]">
                      {item.submissions_count} / {item.max_submissions} bài nộp ·{" "}
                      {item.time_limit_minutes} phút ·{" "}
                      {item.strict_mode ? "Chặn Copy-Paste" : "Tự do"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyExamLink(item.share_slug)}
                    >
                      {copiedSlug === item.share_slug ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                          Đã copy link
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy link thi
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* White-Label Brand Config (4 cols) */}
        <section
          aria-labelledby="brand-heading"
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-4"
        >
          <h2
            id="brand-heading"
            className="text-lg font-bold text-[var(--ink-primary)]"
          >
            Thương hiệu White-Label
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Hiển thị trên Phòng thi, Phiếu báo cáo và Ảnh Thẻ Zalo phụ huynh.
          </p>

          <form onSubmit={handleSaveBrand} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="brand-display-name"
                className="block text-xs font-semibold text-[var(--ink-primary)]"
              >
                Tên lớp hiển thị
              </label>
              <input
                id="brand-display-name"
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="mt-1 block min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="brand-color-hex"
                className="block text-xs font-semibold text-[var(--ink-primary)]"
              >
                Màu thương hiệu (Hex)
              </label>
              <div className="mt-1 flex items-center gap-2.5">
                <input
                  type="color"
                  aria-label="Chọn màu thương hiệu"
                  value={/^#[0-9A-Fa-f]{6}$/.test(brandColor) ? brandColor : "#0F172A"}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded-sm border border-[var(--border-hairline)] bg-transparent p-0.5"
                />
                <input
                  id="brand-color-hex"
                  type="text"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="tabular-score block min-h-[42px] flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="teacher-style-note"
                  className="block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Phong cách chấm AI (Teacher Style Note)
                </label>
                <span className="tabular-score text-[11px] text-[var(--ink-muted)]">
                  {styleNote.length}/240
                </span>
              </div>
              <textarea
                id="teacher-style-note"
                rows={3}
                maxLength={240}
                value={styleNote}
                onChange={(e) => setStyleNote(e.target.value)}
                placeholder="VD: Chấm chặt lỗi ngữ pháp cơ bản, nhận xét gửi phụ huynh nhẹ nhàng..."
                className="mt-1 block w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs leading-relaxed text-[var(--ink-primary)]"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {STYLE_NOTE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setStyleNote(preset.value)}
                    className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--brand-primary)] hover:text-[var(--ink-primary)]"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" disabled={savingBrand} className="w-full">
              {savingBrand ? "Đang lưu..." : "Lưu thương hiệu & Phong cách AI"}
            </Button>

            {brandMessage && (
              <p role="status" className="text-xs font-medium text-[var(--brand-accent-ink)]">
                {brandMessage}
              </p>
            )}
          </form>
        </section>
      </div>

      {/* Submissions Queue */}
      <section
        aria-labelledby="submissions-heading"
        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
      >
        <h2
          id="submissions-heading"
          className="text-lg font-bold text-[var(--ink-primary)]"
        >
          Hàng đợi bài nộp cần duyệt ({submissions.length})
        </h2>

        {submissions.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--ink-muted)]">
            Chưa có bài nộp nào từ học sinh. Bạn có thể bấm{" "}
            <Link
              href="/dashboard/grade/preview"
              className="font-semibold text-[var(--ink-primary)] underline underline-offset-4"
            >
              Bàn duyệt bài 30s (bản mẫu)
            </Link>{" "}
            để trải nghiệm quy trình duyệt bài.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border-hairline)]">
            {submissions.map((sub) => {
              const badge = STATUS_BADGE[sub.status];
              const hasCheatAlert =
                sub.paste_attempts_blocked > 0 || sub.tab_switches_count > 2;
              return (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[var(--ink-primary)]">
                        {sub.student_name_input}
                      </p>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      {sub.overall_band !== null && (
                        <Badge variant="emerald" className="tabular-score">
                          Band {sub.overall_band.toFixed(1)}
                        </Badge>
                      )}
                      {hasCheatAlert && (
                        <Badge variant="grammar">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Paste: {sub.paste_attempts_blocked} · Rời tab:{" "}
                          {sub.tab_switches_count}
                        </Badge>
                      )}
                    </div>
                    <p className="tabular-score mt-1 text-xs text-[var(--ink-muted)]">
                      {sub.word_count} từ · Thời gian server:{" "}
                      {sub.server_duration_seconds
                        ? `${Math.round(sub.server_duration_seconds / 60)} phút`
                        : "—"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/dashboard/grade/${sub.id}`}
                      className="cg-pressable inline-flex min-h-[38px] items-center rounded-md bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-[var(--brand-on-primary)]"
                    >
                      Duyệt bài 30s
                    </Link>
                    {sub.status === "TEACHER_APPROVED" && (
                      <Link
                        href={`/report/${sub.public_report_slug}`}
                        className="cg-pressable inline-flex min-h-[38px] items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)]"
                      >
                        Phiếu phụ huynh
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
