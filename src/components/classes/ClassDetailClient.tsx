"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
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
import {
  formatZaloAccountCards,
  parseExcelStudentPaste,
  type ProvisionedStudentCard,
} from "@/lib/classes/student-utils";
import { PromptBankPicker } from "@/components/assignments/PromptBankPicker";
import {
  BatchGradeButton,
  type BatchGradeItem,
} from "@/components/classes/BatchGradeButton";
import {
  CreateSkillQuizModal,
  type CreatedSkillQuizRow,
} from "@/components/skills/CreateSkillQuizModal";
import {
  CreateSpeakingModal,
  type CreatedSpeakingTaskRow,
} from "@/components/speaking/CreateSpeakingModal";
import { SpeakingReviewModal } from "@/components/speaking/SpeakingReviewModal";
import type {
  SpeakingEvaluation,
  SpeakingPart,
} from "@/lib/speaking/speaking-schema";

export interface ClassDetailInfo {
  id: string;
  name: string;
  class_code: string;
  target_band: number | null;
  description: string | null;
  is_archived: boolean;
  created_at: string;
}

export interface ClassDetailStudent {
  id: string;
  username: string;
  full_name: string;
  parent_phone: string | null;
  target_band: number | null;
  must_change_password: boolean;
  created_at: string;
}

export interface ClassDetailAssignment {
  id: string;
  title: string;
  task_type: "TASK_1" | "TASK_2";
  prompt_text?: string;
  time_limit_minutes: number;
  share_slug: string;
  is_active: boolean;
  created_at: string;
}

export interface ClassDetailSubmission {
  id: string;
  assignment_id: string;
  student_id: string | null;
  student_name_input: string;
  essay_text?: string;
  word_count: number;
  server_duration_seconds: number | null;
  paste_attempts_blocked: number;
  tab_switches_count: number;
  overall_band: number | null;
  status: "STARTED" | "SUBMITTED" | "AI_GRADED" | "TEACHER_APPROVED";
  public_report_slug: string;
  created_at: string;
}

export interface ClassDetailSkillQuiz {
  id: string;
  skill: "READING" | "LISTENING";
  title: string;
  time_limit_minutes: number;
  share_slug: string;
  is_active: boolean;
  question_count: number;
  created_at: string;
}

export interface ClassDetailSkillAttempt {
  id: string;
  quiz_id: string;
  student_id: string | null;
  student_name_input: string;
  correct_count: number;
  total_questions: number;
  band_score: number;
  created_at: string;
}

export interface ClassDetailSpeakingTask {
  id: string;
  part: SpeakingPart;
  title: string;
  prompt_text: string;
  prep_seconds: number;
  max_record_seconds: number;
  share_slug: string;
  is_active: boolean;
  created_at: string;
}

export interface ClassDetailSpeakingSubmission {
  id: string;
  task_id: string;
  student_id: string | null;
  student_name_input: string;
  transcript_text: string;
  duration_seconds: number;
  evaluation: SpeakingEvaluation | null;
  overall_band: number | null;
  status: "SUBMITTED" | "AI_GRADED" | "TEACHER_APPROVED";
  created_at: string;
}

interface ClassDetailClientProps {
  classInfo: ClassDetailInfo;
  students: ClassDetailStudent[];
  assignments: ClassDetailAssignment[];
  submissions: ClassDetailSubmission[];
  skillQuizzes?: ClassDetailSkillQuiz[];
  skillAttempts?: ClassDetailSkillAttempt[];
  speakingTasks?: ClassDetailSpeakingTask[];
  speakingSubmissions?: ClassDetailSpeakingSubmission[];
  initialStudentId?: string;
  aiConfigured?: boolean;
}

const STATUS_META: Record<
  ClassDetailSubmission["status"],
  { label: string; variant: "default" | "vocab" | "coherence" | "praise" }
> = {
  STARTED: { label: "Đang làm bài", variant: "coherence" },
  SUBMITTED: { label: "Chờ AI chấm", variant: "vocab" },
  AI_GRADED: { label: "Chờ GV duyệt 30s", variant: "coherence" },
  TEACHER_APPROVED: { label: "Đã duyệt & xuất báo cáo", variant: "praise" },
};

export function ClassDetailClient({
  classInfo,
  students: initialStudents,
  assignments: initialAssignments,
  submissions: initialSubmissions,
  skillQuizzes: initialSkillQuizzes = [],
  skillAttempts = [],
  speakingTasks: initialSpeakingTasks = [],
  speakingSubmissions: initialSpeakingSubs = [],
  initialStudentId,
  aiConfigured = false,
}: ClassDetailClientProps) {
  const [students, setStudents] = useState<ClassDetailStudent[]>(initialStudents);
  const [assignments, setAssignments] =
    useState<ClassDetailAssignment[]>(initialAssignments);
  const [submissions, setSubmissions] =
    useState<ClassDetailSubmission[]>(initialSubmissions);
  const [skillQuizzes, setSkillQuizzes] =
    useState<ClassDetailSkillQuiz[]>(initialSkillQuizzes);
  const [speakingTasks, setSpeakingTasks] =
    useState<ClassDetailSpeakingTask[]>(initialSpeakingTasks);
  const [speakingSubmissions, setSpeakingSubmissions] =
    useState<ClassDetailSpeakingSubmission[]>(initialSpeakingSubs);
  const [showCreateQuizModal, setShowCreateQuizModal] = useState(false);
  const [showCreateSpeakingModal, setShowCreateSpeakingModal] = useState(false);
  const [reviewingSpeaking, setReviewingSpeaking] =
    useState<ClassDetailSpeakingSubmission | null>(null);
  const [activeTab, setActiveTab] = useState<"students" | "assignments">(
    "students"
  );

  const defaultStudentId =
    initialStudents.find((s) => s.id === initialStudentId)?.id ??
    initialStudents[0]?.id ??
    null;

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    defaultStudentId
  );
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(
    Boolean(initialStudentId)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<{
    fullName: string;
    username: string;
    temporaryPassword: string;
  } | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [copiedZalo, setCopiedZalo] = useState(false);

  // Add Students Modal state (Manual Multi-Row + Bulk Excel)
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [addMode, setAddMode] = useState<"manual" | "excel">("manual");
  const [manualRows, setManualRows] = useState<
    Array<{ id: string; fullName: string; parentPhone: string; targetBand: string }>
  >([
    {
      id: "row-1",
      fullName: "",
      parentPhone: "",
      targetBand:
        classInfo.target_band != null ? String(classInfo.target_band) : "6.5",
    },
  ]);
  const [pasteText, setPasteText] = useState("");
  const [creatingStudents, setCreatingStudents] = useState(false);
  const [studentModalError, setStudentModalError] = useState<string | null>(null);
  const [recentCards, setRecentCards] = useState<ProvisionedStudentCard[]>([]);
  const [copiedModalZalo, setCopiedModalZalo] = useState(false);

  // Create Assignment Modal state (scoped to THIS class)
  const [showCreateAssignmentModal, setShowCreateAssignmentModal] =
    useState(false);
  const [assignTitle, setAssignTitle] = useState("");
  const [assignTaskType, setAssignTaskType] = useState<"TASK_1" | "TASK_2">(
    "TASK_2"
  );
  const [assignPrompt, setAssignPrompt] = useState("");
  const [assignTimeLimit, setAssignTimeLimit] = useState(40);
  const [assignStrictMode, setAssignStrictMode] = useState(true);
  const [creatingAssignment, setCreatingAssignment] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);

  const parsedExcel = useMemo(
    () => parseExcelStudentPaste(pasteText),
    [pasteText]
  );

  const validManualStudents = useMemo(() => {
    return manualRows
      .filter((r) => r.fullName.trim().length > 0)
      .map((r) => {
        const parsedBand = r.targetBand.trim()
          ? Number(r.targetBand.replace(",", "."))
          : null;
        return {
          fullName: r.fullName.trim(),
          parentPhone: r.parentPhone.trim()
            ? r.parentPhone.replace(/\s+/g, "")
            : null,
          targetBand:
            parsedBand != null &&
            !Number.isNaN(parsedBand) &&
            parsedBand >= 0 &&
            parsedBand <= 9 &&
            Math.round(parsedBand * 2) === parsedBand * 2
              ? parsedBand
              : null,
        };
      });
  }, [manualRows]);

  const assignmentMap = useMemo(() => {
    const map = new Map<string, ClassDetailAssignment>();
    for (const a of assignments) map.set(a.id, a);
    return map;
  }, [assignments]);

  const submissionsByStudent = useMemo(() => {
    const map = new Map<string, ClassDetailSubmission[]>();
    for (const sub of submissions) {
      if (!sub.student_id) continue;
      const list = map.get(sub.student_id) ?? [];
      list.push(sub);
      map.set(sub.student_id, list);
    }
    return map;
  }, [submissions]);

  const submissionsCountByAssignment = useMemo(() => {
    const map = new Map<string, number>();
    for (const sub of submissions) {
      if (sub.status === "STARTED") continue;
      map.set(sub.assignment_id, (map.get(sub.assignment_id) ?? 0) + 1);
    }
    return map;
  }, [submissions]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        (s.parent_phone ?? "").includes(q)
    );
  }, [students, searchQuery]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const quizMap = useMemo(() => {
    const map = new Map<string, ClassDetailSkillQuiz>();
    for (const q of skillQuizzes) map.set(q.id, q);
    return map;
  }, [skillQuizzes]);

  const speakingTaskMap = useMemo(() => {
    const map = new Map<string, ClassDetailSpeakingTask>();
    for (const t of speakingTasks) map.set(t.id, t);
    return map;
  }, [speakingTasks]);

  const selectedStudentSpeakingSubs = useMemo(() => {
    if (!selectedStudent) return [];
    return speakingSubmissions.filter((s) => s.student_id === selectedStudent.id);
  }, [selectedStudent, speakingSubmissions]);

  const selectedStudentSkillAttempts = useMemo(() => {
    if (!selectedStudent) return [];
    return skillAttempts.filter((a) => a.student_id === selectedStudent.id);
  }, [selectedStudent, skillAttempts]);

  const selectedStudentSubmissions = useMemo(() => {
    if (!selectedStudent) return [];
    return submissionsByStudent.get(selectedStudent.id) ?? [];
  }, [selectedStudent, submissionsByStudent]);

  const missingAssignments = useMemo(() => {
    if (!selectedStudent) return [];
    const submittedIds = new Set(
      selectedStudentSubmissions
        .filter((s) => s.status !== "STARTED")
        .map((s) => s.assignment_id)
    );
    return assignments.filter((a) => a.is_active && !submittedIds.has(a.id));
  }, [selectedStudent, selectedStudentSubmissions, assignments]);

  // Overall class stats & pending Batch AI Grading items
  const completedSubmissions = submissions.filter((s) => s.status !== "STARTED");
  const pendingBatchItems = useMemo<BatchGradeItem[]>(() => {
    return submissions
      .filter(
        (s) =>
          s.status === "SUBMITTED" &&
          typeof s.essay_text === "string" &&
          s.essay_text.trim().length >= 50
      )
      .map((s) => {
        const assignment = assignmentMap.get(s.assignment_id);
        return {
          submissionId: s.id,
          studentName: s.student_name_input || "Học sinh",
          taskType: assignment?.task_type ?? "TASK_2",
          promptText: assignment?.prompt_text || "IELTS Writing Essay Prompt",
          essayText: s.essay_text!,
        };
      });
  }, [submissions, assignmentMap]);

  function handleBatchItemGraded(submissionId: string, overallBand: number) {
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId
          ? { ...s, status: "AI_GRADED", overall_band: overallBand }
          : s
      )
    );
  }
  const gradedScores = submissions
    .filter((s) => s.overall_band != null)
    .map((s) => s.overall_band as number);
  const classAvgBand =
    gradedScores.length > 0
      ? (
          gradedScores.reduce((acc, v) => acc + v, 0) / gradedScores.length
        ).toFixed(1)
      : "—";

  function addManualRow() {
    setManualRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${prev.length + 1}`,
        fullName: "",
        parentPhone: "",
        targetBand:
          classInfo.target_band != null ? String(classInfo.target_band) : "6.5",
      },
    ]);
  }

  function updateManualRow(
    rowId: string,
    field: "fullName" | "parentPhone" | "targetBand",
    value: string
  ) {
    setManualRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row))
    );
  }

  function removeManualRow(rowId: string) {
    setManualRows((prev) =>
      prev.length > 1 ? prev.filter((r) => r.id !== rowId) : prev
    );
  }

  async function submitNewStudents(
    payloadStudents: Array<{
      fullName: string;
      parentPhone?: string | null;
      targetBand?: number | null;
    }>,
    sourceMode: "manual" | "excel"
  ) {
    setStudentModalError(null);
    if (payloadStudents.length === 0) {
      setStudentModalError(
        sourceMode === "manual"
          ? "Vui lòng nhập họ tên cho ít nhất 1 học sinh."
          : "Vui lòng dán ít nhất 1 dòng học sinh hợp lệ."
      );
      return;
    }

    setCreatingStudents(true);
    try {
      const res = await fetch(`/api/classes/${classInfo.id}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: payloadStudents }),
      });
      const json = await res.json();
      if (!json.ok) {
        setStudentModalError(
          json.error?.messageVi || "Không thể tạo tài khoản học sinh."
        );
        return;
      }

      const createdList = (json.data.created ?? []) as Array<{
        id: string;
        username: string;
        fullName: string;
        parentPhone: string | null;
        targetBand: number | null;
        temporaryPassword: string;
      }>;
      const failureList = (json.data.failures ?? []) as Array<{
        fullName: string;
        reason: string;
      }>;

      if (failureList.length > 0) {
        setStudentModalError(
          `Có ${failureList.length} học sinh chưa tạo được: ${failureList
            .map((f) => `${f.fullName} (${f.reason})`)
            .join("; ")}`
        );
      }

      if (createdList.length > 0) {
        setRecentCards(
          createdList.map((s) => ({
            fullName: s.fullName,
            username: s.username,
            temporaryPassword: s.temporaryPassword,
            parentPhone: s.parentPhone,
          }))
        );

        const appended: ClassDetailStudent[] = createdList.map((s) => ({
          id: s.id,
          username: s.username,
          full_name: s.fullName,
          parent_phone: s.parentPhone,
          target_band: s.targetBand,
          must_change_password: true,
          created_at: new Date().toISOString(),
        }));

        setStudents((prev) => [...prev, ...appended]);
        if (!selectedStudentId && appended[0]) {
          setSelectedStudentId(appended[0].id);
        }

        if (failureList.length === 0) {
          if (sourceMode === "excel") {
            setPasteText("");
          } else {
            setManualRows([
              {
                id: `row-${Date.now()}`,
                fullName: "",
                parentPhone: "",
                targetBand:
                  classInfo.target_band != null
                    ? String(classInfo.target_band)
                    : "6.5",
              },
            ]);
          }
        }
      }
    } catch {
      setStudentModalError("Lỗi kết nối khi tạo tài khoản học sinh.");
    } finally {
      setCreatingStudents(false);
    }
  }

  async function handleCopyModalZalo() {
    if (recentCards.length === 0) return;
    const text = formatZaloAccountCards(
      classInfo.name,
      `${window.location.origin}/login?tab=student`,
      recentCards
    );
    await navigator.clipboard.writeText(text);
    setCopiedModalZalo(true);
    setTimeout(() => setCopiedModalZalo(false), 2500);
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
          title: assignTitle.trim(),
          taskType: assignTaskType,
          promptText: assignPrompt.trim(),
          classId: classInfo.id,
          timeLimitMinutes: assignTimeLimit,
          strictMode: assignStrictMode,
          maxSubmissions: 60,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: {
          id: string;
          title: string;
          task_type: "TASK_1" | "TASK_2";
          time_limit_minutes: number;
          share_slug: string;
          is_active: boolean;
          created_at: string;
        };
        error?: { messageVi?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setAssignmentError(
          json.error?.messageVi || "Không thể tạo đề bài mới cho lớp."
        );
        return;
      }

      setAssignments((prev) => [json.data!, ...prev]);
      setAssignTitle("");
      setAssignPrompt("");
      setShowCreateAssignmentModal(false);
      setActiveTab("assignments");
    } catch {
      setAssignmentError("Lỗi kết nối khi tạo đề bài.");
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

  async function handleResetPassword(student: ClassDetailStudent) {
    setResettingId(student.id);
    setResetError(null);
    setResetNotice(null);
    try {
      const res = await fetch(
        `/api/classes/${classInfo.id}/students/${student.id}/reset-password`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!json.ok) {
        setResetError(json.error?.messageVi || "Không thể đặt lại mật khẩu.");
        return;
      }
      setResetNotice({
        fullName: json.data.fullName,
        username: json.data.username,
        temporaryPassword: json.data.temporaryPassword,
      });
    } catch {
      setResetError("Lỗi kết nối khi đặt lại mật khẩu.");
    } finally {
      setResettingId(null);
    }
  }

  async function handleCopyResetZalo() {
    if (!resetNotice) return;
    const text = formatZaloAccountCards(
      classInfo.name,
      `${window.location.origin}/login?tab=student`,
      [resetNotice]
    );
    await navigator.clipboard.writeText(text);
    setCopiedZalo(true);
    setTimeout(() => setCopiedZalo(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <Link
            href="/dashboard/classes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Danh sách lớp học
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {classInfo.name}
            </h1>
            <Badge variant="secondary" className="font-mono">
              {classInfo.class_code}
            </Badge>
            {classInfo.target_band != null && (
              <Badge variant="emerald">Mục tiêu Band {classInfo.target_band}</Badge>
            )}
          </div>
          {classInfo.description && (
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              {classInfo.description}
            </p>
          )}
        </div>

        {/* Inline Actions — stay right inside THIS class! */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setStudentModalError(null);
              setRecentCards([]);
              setShowAddStudentModal(true);
            }}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Thêm học sinh
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowCreateQuizModal(true)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Reading / Listening
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowCreateSpeakingModal(true)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Speaking
          </Button>
          <Button
            type="button"
            onClick={() => {
              setAssignmentError(null);
              setShowCreateAssignmentModal(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Giao đề Writing
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Sĩ số lớp</CardDescription>
            <CardTitle className="tabular-score text-2xl">
              {students.length} học sinh
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Đề bài đã giao</CardDescription>
            <CardTitle className="tabular-score text-2xl">
              {assignments.length} đề
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng lượt đã nộp</CardDescription>
            <CardTitle className="tabular-score text-2xl">
              {completedSubmissions.length} bài
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Band trung bình lớp</CardDescription>
            <CardTitle className="tabular-score text-2xl text-[var(--brand-accent-ink)]">
              {classAvgBand}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* V3.1 Module 3: Batch AI Grading Banner when SUBMITTED essays exist */}
      <BatchGradeButton
        pendingItems={pendingBatchItems}
        aiConfigured={aiConfigured}
        onItemGraded={handleBatchItemGraded}
      />

      {/* Clean 2-Tab Workspace Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => setActiveTab("students")}
          className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors sm:px-4 ${
            activeTab === "students"
              ? "border-[var(--brand-primary)] text-[var(--ink-primary)]"
              : "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          Học sinh &amp; Lịch sử ({students.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("assignments")}
          className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors sm:px-4 ${
            activeTab === "assignments"
              ? "border-[var(--brand-primary)] text-[var(--ink-primary)]"
              : "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Đề bài của lớp ({assignments.length + skillQuizzes.length + speakingTasks.length})
        </button>
      </div>

      {/* TAB 1: Students & Per-Student Submission History */}
      {activeTab === "students" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Student Roster (hidden on mobile when viewing student detail) */}
          <Card
            className={`lg:col-span-4 lg:block ${
              mobileShowDetail ? "hidden" : "block"
            }`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">
                  Danh sách học sinh ({students.length})
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStudentModalError(null);
                    setRecentCards([]);
                    setShowAddStudentModal(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm
                </Button>
              </div>
              <CardDescription>
                Chọn từng em để xem chi tiết lịch sử làm bài và điểm số.
              </CardDescription>
              <div className="relative mt-2">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc username..."
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-8 pr-3 text-xs text-[var(--ink-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {filteredStudents.length === 0 ? (
                <div className="py-6 text-center">
                  <p className="text-xs text-[var(--ink-muted)]">
                    {students.length === 0
                      ? "Lớp chưa có học sinh nào."
                      : "Không tìm thấy học sinh phù hợp."}
                  </p>
                  {students.length === 0 && (
                    <Button
                      type="button"
                      size="sm"
                      className="mt-3"
                      onClick={() => setShowAddStudentModal(true)}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Thêm học sinh ngay
                    </Button>
                  )}
                </div>
              ) : (
                filteredStudents.map((st) => {
                  const stSubs = (submissionsByStudent.get(st.id) ?? []).filter(
                    (s) => s.status !== "STARTED"
                  );
                  const stBands = stSubs
                    .filter((s) => s.overall_band != null)
                    .map((s) => s.overall_band as number);
                  const avg =
                    stBands.length > 0
                      ? (
                          stBands.reduce((a, b) => a + b, 0) / stBands.length
                        ).toFixed(1)
                      : null;
                  const isSelected = st.id === selectedStudentId;

                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(st.id);
                        setMobileShowDetail(true);
                        setResetNotice(null);
                        setResetError(null);
                      }}
                      className={`w-full rounded-md border p-3 text-left transition-colors ${
                        isSelected
                          ? "border-[var(--brand-primary)] bg-[var(--bg-subtle)]"
                          : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--ink-primary)]">
                          {st.full_name}
                        </span>
                        {avg ? (
                          <Badge variant="emerald">Band {avg}</Badge>
                        ) : (
                          <Badge variant="secondary">Chưa có điểm</Badge>
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-[var(--ink-muted)]">
                        <span className="font-mono">{st.username}</span>
                        <span>
                          Đã nộp: <strong>{stSubs.length}</strong>/{assignments.length}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Right: Selected Student Detail & Submission History */}
          <div
            className={`space-y-6 lg:col-span-8 lg:block ${
              mobileShowDetail ? "block" : "hidden"
            }`}
          >
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] lg:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Quay lại danh sách học sinh
            </button>
            {!selectedStudent ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-[var(--ink-muted)]">
                  Chọn một học sinh ở danh sách bên trái (hoặc bấm <strong>Thêm học sinh</strong>) để xem lịch sử nộp bài và chấm điểm.
                </CardContent>
              </Card>
            ) : (
              <>
                <Card>
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        {selectedStudent.full_name}
                      </CardTitle>
                      <CardDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span>
                          Tài khoản:{" "}
                          <strong className="font-mono text-[var(--ink-primary)]">
                            {selectedStudent.username}
                          </strong>
                        </span>
                        <span>
                          SĐT Phụ huynh:{" "}
                          <strong className="text-[var(--ink-primary)]">
                            {selectedStudent.parent_phone || "Chưa cập nhật"}
                          </strong>
                        </span>
                        {selectedStudent.target_band != null && (
                          <span>
                            Mục tiêu:{" "}
                            <strong className="text-[var(--ink-primary)]">
                              Band {selectedStudent.target_band}
                            </strong>
                          </span>
                        )}
                      </CardDescription>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={resettingId === selectedStudent.id}
                      onClick={() => handleResetPassword(selectedStudent)}
                    >
                      {resettingId === selectedStudent.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <KeyRound className="h-3.5 w-3.5" />
                      )}
                      Đặt lại mật khẩu
                    </Button>
                  </CardHeader>

                  {(resetError || resetNotice) && (
                    <CardContent className="pt-0">
                      {resetError && (
                        <p className="text-xs font-medium text-red-600">
                          {resetError}
                        </p>
                      )}
                      {resetNotice && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-950">
                          <span>
                            Mật khẩu tạm mới của <strong>{resetNotice.fullName}</strong>:{" "}
                            <strong className="font-mono">
                              {resetNotice.temporaryPassword}
                            </strong>
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleCopyResetZalo}
                          >
                            {copiedZalo ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedZalo ? "Đã copy!" : "Copy gửi Zalo"}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Lịch sử làm bài &amp; nộp bài ({selectedStudentSubmissions.length})
                    </CardTitle>
                    <CardDescription>
                      Theo dõi thời gian làm bài, cảnh báo chống gian lận và mở thẳng Bàn duyệt 30 giây.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {selectedStudentSubmissions.length === 0 ? (
                      <div className="rounded-md border border-dashed border-[var(--border-hairline)] py-8 text-center text-sm text-[var(--ink-muted)]">
                        Học sinh này chưa có lượt làm bài nào trong lớp.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {selectedStudentSubmissions.map((sub) => {
                          const assignment = assignmentMap.get(sub.assignment_id);
                          const meta = STATUS_META[sub.status];
                          const durationMin =
                            sub.server_duration_seconds != null
                              ? Math.max(
                                  1,
                                  Math.round(sub.server_duration_seconds / 60)
                                )
                              : null;
                          const hasAntiCheatFlag =
                            sub.paste_attempts_blocked > 0 ||
                            sub.tab_switches_count > 0;

                          return (
                            <div
                              key={sub.id}
                              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-sm text-[var(--ink-primary)]">
                                      {assignment?.title || "Bài thi IELTS Writing"}
                                    </span>
                                    <Badge variant={meta.variant}>{meta.label}</Badge>
                                    {sub.overall_band != null && (
                                      <Badge variant="emerald">
                                        Band {sub.overall_band.toFixed(1)}
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-muted)]">
                                    <span>
                                      Nộp lúc:{" "}
                                      {new Date(sub.created_at).toLocaleString("vi-VN")}
                                    </span>
                                    <span>{sub.word_count} từ</span>
                                    {durationMin != null && (
                                      <span className="inline-flex items-center gap-1">
                                        <Clock className="h-3 w-3" aria-hidden="true" />
                                        {durationMin} phút
                                      </span>
                                    )}
                                  </div>

                                  {hasAntiCheatFlag && (
                                    <div className="mt-2 inline-flex items-center gap-1.5 rounded bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900">
                                      <AlertTriangle
                                        className="h-3.5 w-3.5 text-amber-600"
                                        aria-hidden="true"
                                      />
                                      Chống gian lận: {sub.paste_attempts_blocked} lần dán
                                      • {sub.tab_switches_count} lần chuyển tab
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {sub.status !== "STARTED" && (
                                    <Link
                                      href={`/dashboard/grade/${sub.id}`}
                                      className="cg-pressable inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-3 text-xs font-semibold text-[var(--brand-on-primary)]"
                                    >
                                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                      {sub.status === "SUBMITTED"
                                        ? "Chấm AI & Duyệt"
                                        : "Mở bàn duyệt 30s"}
                                    </Link>
                                  )}
                                  {sub.status === "TEACHER_APPROVED" &&
                                    sub.public_report_slug && (
                                      <Link
                                        href={`/report/${sub.public_report_slug}`}
                                        target="_blank"
                                        className="cg-pressable inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                                      >
                                        Báo cáo PH
                                        <ExternalLink
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                      </Link>
                                    )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {selectedStudentSpeakingSubs.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">
                        Lịch sử IELTS Speaking ({selectedStudentSpeakingSubs.length})
                      </CardTitle>
                      <CardDescription>
                        Xem transcript, chỉnh điểm 4 tiêu chí FC/LR/GRA/PR và duyệt trong 30 giây.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {selectedStudentSpeakingSubs.map((sp) => {
                        const t = speakingTaskMap.get(sp.task_id);
                        return (
                          <div
                            key={sp.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="secondary">
                                  {t?.part.replace("_", " ") || "Speaking"}
                                </Badge>
                                <span className="font-semibold text-[var(--ink-primary)]">
                                  {t?.title || "Bài thi IELTS Speaking"}
                                </span>
                                {sp.overall_band != null && (
                                  <Badge variant="emerald">
                                    Band {sp.overall_band.toFixed(1)}
                                  </Badge>
                                )}
                              </div>
                              <p className="mt-1 text-[var(--ink-muted)]">
                                {sp.duration_seconds}s ·{" "}
                                {sp.status === "TEACHER_APPROVED"
                                  ? "Đã duyệt"
                                  : sp.status === "AI_GRADED"
                                    ? "AI đã chấm nháp"
                                    : "Chờ chấm"}{" "}
                                · {new Date(sp.created_at).toLocaleString("vi-VN")}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setReviewingSpeaking(sp)}
                            >
                              {sp.status === "TEACHER_APPROVED"
                                ? "Xem / Sửa điểm"
                                : "Duyệt Speaking 30s"}
                            </Button>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                )}

                {selectedStudentSkillAttempts.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">
                        Lịch sử IELTS Reading &amp; Listening ({selectedStudentSkillAttempts.length})
                      </CardTitle>
                      <CardDescription>
                        Điểm tự động quy đổi theo thang Band chuẩn IDP/BC.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {selectedStudentSkillAttempts.map((att) => {
                        const qz = quizMap.get(att.quiz_id);
                        return (
                          <div
                            key={att.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="secondary">
                                  {qz?.skill === "LISTENING" ? "Listening" : "Reading"}
                                </Badge>
                                <span className="font-semibold text-[var(--ink-primary)]">
                                  {qz?.title || "Bài luyện tập IELTS"}
                                </span>
                              </div>
                              <p className="mt-1 text-[var(--ink-muted)]">
                                Đúng {att.correct_count}/{att.total_questions} câu ·{" "}
                                {new Date(att.created_at).toLocaleString("vi-VN")}
                              </p>
                            </div>
                            <Badge variant="emerald">
                              Band {att.band_score.toFixed(1)}
                            </Badge>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                )}

                {missingAssignments.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">
                        Bài tập chưa nộp ({missingAssignments.length})
                      </CardTitle>
                      <CardDescription>
                        Copy nhanh link phòng thi để nhắc {selectedStudent.full_name} hoàn thành bài.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {missingAssignments.map((a) => (
                        <div
                          key={a.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-3 py-2.5 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {a.title}
                            </span>
                            <span className="ml-2 text-[var(--ink-muted)]">
                              ({a.task_type === "TASK_1" ? "Task 1" : "Task 2"} •{" "}
                              {a.time_limit_minutes} phút)
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleCopyExamLink(a.share_slug)}
                          >
                            {copiedSlug === a.share_slug ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedSlug === a.share_slug
                              ? "Đã copy link!"
                              : "Copy link đề"}
                          </Button>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Class Assignments (Writing + Reading & Listening) */}
      {activeTab === "assignments" && (
        <div className="space-y-6">
          {/* Speaking Tasks Card */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Đề IELTS Speaking ({speakingTasks.length})
                </CardTitle>
                <CardDescription>
                  Học sinh thu âm trực tiếp trên điện thoại/máy tính, AI chấm nháp 4 tiêu chí FC/LR/GRA/PR.
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowCreateSpeakingModal(true)}
              >
                <Plus className="h-4 w-4" />
                Giao đề Speaking
              </Button>
            </CardHeader>
            <CardContent>
              {speakingTasks.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--ink-muted)]">
                  Chưa có đề Speaking nào trong lớp này.
                </p>
              ) : (
                <div className="space-y-3">
                  {speakingTasks.map((t) => {
                    const taskSubs = speakingSubmissions.filter(
                      (s) => s.task_id === t.id
                    );
                    return (
                      <div
                        key={t.id}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="secondary">
                                {t.part.replace("_", " ")}
                              </Badge>
                              <span className="font-semibold text-sm text-[var(--ink-primary)]">
                                {t.title}
                              </span>
                              <Badge variant="emerald">
                                {taskSubs.length} bài thu âm
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-[var(--ink-muted)]">
                              Chuẩn bị: {t.prep_seconds}s · Thu tối đa:{" "}
                              {t.max_record_seconds}s
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(
                                    `${window.location.origin}/speak/${t.share_slug}`
                                  );
                                  setCopiedSlug(t.share_slug);
                                  setTimeout(() => setCopiedSlug(null), 2000);
                                } catch {
                                  // ignore
                                }
                              }}
                            >
                              {copiedSlug === t.share_slug ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              {copiedSlug === t.share_slug
                                ? "Đã copy link!"
                                : "Copy link thu âm"}
                            </Button>
                            <Link
                              href={`/speak/${t.share_slug}`}
                              target="_blank"
                              className="cg-pressable inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                            >
                              Mở phòng thu
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>

                        {/* List all submitted Speaking recordings directly under this task */}
                        {taskSubs.length > 0 && (
                          <div className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                              Bài thu âm đã nộp ({taskSubs.length})
                            </p>
                            {taskSubs.map((sp) => (
                              <div
                                key={sp.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-[var(--ink-primary)]">
                                      {sp.student_name_input}
                                    </span>
                                    {sp.overall_band != null && (
                                      <Badge variant="emerald">
                                        Band {sp.overall_band.toFixed(1)}
                                      </Badge>
                                    )}
                                    <Badge
                                      variant={
                                        sp.status === "TEACHER_APPROVED"
                                          ? "praise"
                                          : "vocab"
                                      }
                                    >
                                      {sp.status === "TEACHER_APPROVED"
                                        ? "Đã duyệt"
                                        : sp.status === "AI_GRADED"
                                          ? "AI đã chấm nháp"
                                          : "Chờ GV nghe & chấm"}
                                    </Badge>
                                  </div>
                                  <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                                    Thời lượng: {sp.duration_seconds}s · Nộp lúc{" "}
                                    {new Date(sp.created_at).toLocaleString("vi-VN")}
                                  </p>
                                </div>
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => setReviewingSpeaking(sp)}
                                >
                                  {sp.status === "TEACHER_APPROVED"
                                    ? "Nghe & Sửa điểm"
                                    : "Nghe & Duyệt 30s"}
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Đề IELTS Reading &amp; Listening ({skillQuizzes.length})
                </CardTitle>
                <CardDescription>
                  Tự chấm 0 giây theo thang Band IDP/BC — copy link gửi thẳng nhóm Zalo.
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowCreateQuizModal(true)}
              >
                <Plus className="h-4 w-4" />
                Giao Reading / Listening
              </Button>
            </CardHeader>
            <CardContent>
              {skillQuizzes.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--ink-muted)]">
                  Chưa có bài Reading / Listening nào trong lớp này.
                </p>
              ) : (
                <div className="space-y-3">
                  {skillQuizzes.map((qz) => {
                    const quizAttempts = skillAttempts.filter(
                      (a) => a.quiz_id === qz.id
                    );
                    return (
                      <div
                        key={qz.id}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="secondary">
                                {qz.skill === "LISTENING" ? "Listening" : "Reading"}
                              </Badge>
                              <span className="font-semibold text-sm text-[var(--ink-primary)]">
                                {qz.title}
                              </span>
                              <Badge variant="emerald">
                                {quizAttempts.length} lượt làm · {qz.question_count} câu
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-[var(--ink-muted)]">
                              Thời gian: {qz.time_limit_minutes} phút · Tạo ngày{" "}
                              {new Date(qz.created_at).toLocaleDateString("vi-VN")}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(
                                    `${window.location.origin}/quiz/${qz.share_slug}`
                                  );
                                  setCopiedSlug(qz.share_slug);
                                  setTimeout(() => setCopiedSlug(null), 2000);
                                } catch {
                                  // ignore
                                }
                              }}
                            >
                              {copiedSlug === qz.share_slug ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              {copiedSlug === qz.share_slug
                                ? "Đã copy link!"
                                : "Copy link làm bài"}
                            </Button>
                            <Link
                              href={`/quiz/${qz.share_slug}`}
                              target="_blank"
                              className="cg-pressable inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                            >
                              Mở bài
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>

                        {quizAttempts.length > 0 && (
                          <div className="mt-3 space-y-1.5 border-t border-[var(--border-hairline)] pt-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                              Lượt làm bài gần đây ({quizAttempts.length})
                            </p>
                            {quizAttempts.map((att) => (
                              <div
                                key={att.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-3 py-2 text-xs"
                              >
                                <span>
                                  <strong>{att.student_name_input}</strong> · Đúng{" "}
                                  {att.correct_count}/{att.total_questions} câu ·{" "}
                                  <span className="text-[var(--ink-muted)]">
                                    {new Date(att.created_at).toLocaleString("vi-VN")}
                                  </span>
                                </span>
                                <Badge variant="emerald">
                                  Band {att.band_score.toFixed(1)}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Đề IELTS Writing đã giao ({assignments.length})
                </CardTitle>
                <CardDescription>
                  Copy link phòng thi chống gian lận gửi vào nhóm Zalo lớp.
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setAssignmentError(null);
                  setShowCreateAssignmentModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Giao đề Writing
              </Button>
            </CardHeader>
          <CardContent>
            {assignments.length === 0 ? (
              <div className="rounded-md border border-dashed border-[var(--border-hairline)] py-10 text-center">
                <p className="text-sm text-[var(--ink-muted)]">
                  Chưa có đề bài nào được giao riêng cho lớp này.
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="mt-3"
                  onClick={() => setShowCreateAssignmentModal(true)}
                >
                  <Plus className="h-4 w-4" />
                  Tạo đề bài đầu tiên
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {assignments.map((a) => {
                  const subCount = submissionsCountByAssignment.get(a.id) ?? 0;
                  return (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-[var(--ink-primary)]">
                            {a.title}
                          </span>
                          <Badge variant="secondary">
                            {a.task_type === "TASK_1" ? "Task 1" : "Task 2"}
                          </Badge>
                          <Badge variant="emerald">
                            {subCount}/{students.length} đã nộp
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          Thời gian: {a.time_limit_minutes} phút • Tạo ngày{" "}
                          {new Date(a.created_at).toLocaleDateString("vi-VN")}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyExamLink(a.share_slug)}
                        >
                          {copiedSlug === a.share_slug ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedSlug === a.share_slug
                            ? "Đã copy link!"
                            : "Copy link phòng thi"}
                        </Button>
                        <Link
                          href={`/exam/${a.share_slug}`}
                          target="_blank"
                          className="cg-pressable inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                        >
                          Mở đề
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
        </div>
      )}

      {/* MODAL 4: Create Speaking Task RIGHT INSIDE CLASS */}
      {showCreateSpeakingModal && (
        <CreateSpeakingModal
          classId={classInfo.id}
          className={classInfo.name}
          onClose={() => setShowCreateSpeakingModal(false)}
          onCreated={(created: CreatedSpeakingTaskRow) => {
            setSpeakingTasks((prev) => [created, ...prev]);
            setActiveTab("assignments");
          }}
        />
      )}

      {/* MODAL 5: 30s Speaking Review Studio */}
      {reviewingSpeaking && (
        <SpeakingReviewModal
          submissionId={reviewingSpeaking.id}
          studentName={reviewingSpeaking.student_name_input}
          taskTitle={
            speakingTaskMap.get(reviewingSpeaking.task_id)?.title ||
            "IELTS Speaking"
          }
          initialEvaluation={
            reviewingSpeaking.evaluation ?? {
              transcript:
                reviewingSpeaking.transcript_text ||
                "(Chưa có transcript — Giáo viên có thể nhập ghi chú & chấm trực tiếp)",
              overallBand: reviewingSpeaking.overall_band ?? 6.0,
              criteria: {
                fc: { band: 6.0, commentVi: "Tốc độ nói ổn định, cần giảm ngập ngừng." },
                lr: { band: 6.0, commentVi: "Từ vựng rõ ý, nên thêm collocation tự nhiên." },
                gra: { band: 6.0, commentVi: "Cấu trúc câu đúng cơ bản, cần thêm câu phức." },
                pr: { band: 6.0, commentVi: "Phát âm dễ nghe, chú ý âm cuối." },
              },
              pronunciationNotesVi: "Chú ý trọng âm từ và âm cuối /s/, /ed/.",
              teacherSummaryVi: "Học sinh đã hoàn thành bài nói.",
              upgradedResponses: [],
            }
          }
          onClose={() => setReviewingSpeaking(null)}
          onApproved={(subId, band, finalEval) => {
            setSpeakingSubmissions((prev) =>
              prev.map((s) =>
                s.id === subId
                  ? {
                      ...s,
                      overall_band: band,
                      evaluation: finalEval,
                      transcript_text: finalEval.transcript,
                      status: "TEACHER_APPROVED",
                    }
                  : s
              )
            );
          }}
        />
      )}

      {/* MODAL 3: Create Reading / Listening Quiz RIGHT INSIDE CLASS */}
      {showCreateQuizModal && (
        <CreateSkillQuizModal
          classId={classInfo.id}
          className={classInfo.name}
          onClose={() => setShowCreateQuizModal(false)}
          onCreated={(created: CreatedSkillQuizRow) => {
            setSkillQuizzes((prev) => [created, ...prev]);
            setActiveTab("assignments");
          }}
        />
      )}

      {/* MODAL 1: Add Students (Manual Multi-Row + Bulk Excel) RIGHT INSIDE CLASS */}
      {showAddStudentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-students-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="add-students-modal-title"
                  className="text-lg font-bold text-[var(--ink-primary)]"
                >
                  Thêm học sinh vào lớp {classInfo.name}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Tài khoản &amp; mật khẩu tạm sẽ được cấp ngay để bạn copy 1 chạm gửi nhóm Zalo lớp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddStudentModal(false)}
                aria-label="Đóng"
                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="mt-4 inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setAddMode("manual");
                  setStudentModalError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                  addMode === "manual"
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Thêm thủ công (1 hoặc nhiều em)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddMode("excel");
                  setStudentModalError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                  addMode === "excel"
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                Dán hàng loạt từ Excel
              </button>
            </div>

            <div className="mt-4">
              {addMode === "manual" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitNewStudents(validManualStudents, "manual");
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-2">
                    {manualRows.map((row, idx) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-1 gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-2.5 sm:grid-cols-12"
                      >
                        <div className="sm:col-span-5">
                          <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                            Họ và tên #{idx + 1} *
                          </label>
                          <input
                            type="text"
                            value={row.fullName}
                            onChange={(e) =>
                              updateManualRow(row.id, "fullName", e.target.value)
                            }
                            placeholder="VD: Nguyễn Minh Quân"
                            className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                            SĐT phụ huynh
                          </label>
                          <input
                            type="tel"
                            value={row.parentPhone}
                            onChange={(e) =>
                              updateManualRow(row.id, "parentPhone", e.target.value)
                            }
                            placeholder="0912345678"
                            className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm"
                          />
                        </div>
                        <div className="flex items-end gap-2 sm:col-span-3">
                          <div className="flex-1">
                            <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                              Band mục tiêu
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="9"
                              value={row.targetBand}
                              onChange={(e) =>
                                updateManualRow(row.id, "targetBand", e.target.value)
                              }
                              className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm"
                            />
                          </div>
                          {manualRows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeManualRow(row.id)}
                              title="Xóa dòng này"
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-red-300 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {studentModalError && (
                    <p className="text-xs font-medium text-red-600">
                      {studentModalError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addManualRow}
                    >
                      <Plus className="h-4 w-4" />
                      Thêm dòng học sinh
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        creatingStudents || validManualStudents.length === 0
                      }
                    >
                      {creatingStudents ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserPlus className="h-4 w-4" />
                      )}
                      Tạo {validManualStudents.length || ""} tài khoản
                    </Button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitNewStudents(parsedExcel.students, "excel");
                  }}
                  className="space-y-3"
                >
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Dán từ Excel/Sheets theo định dạng:{" "}
                    <code className="rounded bg-[var(--bg-subtle)] px-1 py-0.5">
                      Họ tên | SĐT phụ huynh | Band mục tiêu
                    </code>
                  </p>
                  <textarea
                    rows={5}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={"Nguyễn Minh Quân | 0912345678 | 6.5\nTrần Gia Hân | 0987654321 | 7.0"}
                    className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono text-xs"
                  />
                  {parsedExcel.errors.length > 0 && (
                    <div className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
                      {parsedExcel.errors.map((err, i) => (
                        <p key={i}>{err}</p>
                      ))}
                    </div>
                  )}
                  {studentModalError && (
                    <p className="text-xs font-medium text-red-600">
                      {studentModalError}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[var(--ink-muted)]">
                      Hợp lệ: <strong>{parsedExcel.students.length}</strong> học sinh
                    </span>
                    <Button
                      type="submit"
                      disabled={
                        creatingStudents || parsedExcel.students.length === 0
                      }
                    >
                      {creatingStudents ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      Tạo {parsedExcel.students.length || ""} tài khoản
                    </Button>
                  </div>
                </form>
              )}

              {recentCards.length > 0 && (
                <div className="mt-5 rounded-lg border border-emerald-300 bg-emerald-50/80 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-emerald-950">
                      Đã cấp {recentCards.length} tài khoản mới (MK tạm chỉ hiện 1 lần)
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleCopyModalZalo}
                    >
                      {copiedModalZalo ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedModalZalo
                        ? "Đã copy gửi Zalo!"
                        : "Copy Thẻ Tài Khoản Zalo"}
                    </Button>
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-xs text-emerald-950">
                    {recentCards.map((c) => (
                      <div
                        key={c.username}
                        className="flex flex-wrap items-center justify-between gap-2 rounded bg-white/90 px-2.5 py-1.5 font-mono"
                      >
                        <span className="font-sans font-medium">
                          {c.fullName}
                        </span>
                        <span>
                          ID: <strong>{c.username}</strong> • MK:{" "}
                          <strong>{c.temporaryPassword}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Create Assignment RIGHT INSIDE CLASS */}
      {showCreateAssignmentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-assignment-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="create-assignment-modal-title"
                  className="text-lg font-bold text-[var(--ink-primary)]"
                >
                  Giao đề bài mới cho lớp {classInfo.name}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Đề bài sẽ xuất hiện ngay trong Cổng Học sinh của toàn bộ học sinh lớp này.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateAssignmentModal(false)}
                aria-label="Đóng"
                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="mt-4 space-y-4">
              <PromptBankPicker
                onSelectPrompt={(picked) => {
                  setAssignTitle(picked.title);
                  setAssignTaskType(picked.taskType);
                  setAssignPrompt(picked.promptText);
                  setAssignTimeLimit(picked.recommendedMinutes);
                }}
              />

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Tiêu đề đề bài *
                  </label>
                  <input
                    type="text"
                    required
                    value={assignTitle}
                    onChange={(e) => setAssignTitle(e.target.value)}
                    placeholder="VD: Homework Tuần 4 — Urban Traffic"
                    className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Loại bài
                  </label>
                  <select
                    value={assignTaskType}
                    onChange={(e) =>
                      setAssignTaskType(e.target.value as "TASK_1" | "TASK_2")
                    }
                    className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-sm"
                  >
                    <option value="TASK_2">Task 2</option>
                    <option value="TASK_1">Task 1</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Nội dung đề bài IELTS *
                </label>
                <textarea
                  rows={4}
                  required
                  value={assignPrompt}
                  onChange={(e) => setAssignPrompt(e.target.value)}
                  placeholder="Nhập đầy đủ đề bài IELTS Writing..."
                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <label className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                  <span>Thời gian (phút)</span>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={assignTimeLimit}
                    onChange={(e) =>
                      setAssignTimeLimit(Number(e.target.value) || 40)
                    }
                    className="tabular-score w-16 rounded border border-[var(--border-hairline)] px-2 py-1"
                  />
                </label>
                <label className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                  <input
                    type="checkbox"
                    checked={assignStrictMode}
                    onChange={(e) => setAssignStrictMode(e.target.checked)}
                  />
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Khóa Copy-Paste &amp; theo dõi chuyển tab
                </label>
              </div>

              {assignmentError && (
                <p className="text-xs font-medium text-red-600">
                  {assignmentError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateAssignmentModal(false)}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={creatingAssignment}>
                  {creatingAssignment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Tạo đề &amp; Giao lớp ngay
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
