"use client";

import { useEffect, useState, useMemo, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

export interface ClassItem {
  id: string;
  name: string;
  class_code: string;
  target_band: number | null;
  description: string | null;
  is_archived: boolean;
  student_count: number;
}

export interface StudentItem {
  id: string;
  username: string;
  full_name: string;
  parent_phone: string | null;
  target_band: number | null;
  must_change_password: boolean;
  created_at: string;
}

interface ClassesWorkspaceProps {
  initialClasses: ClassItem[];
  initialQuota: {
    activeCount: number;
    limit: number | null;
    hasUnlimited: boolean;
    planTier: string;
  };
}

export function ClassesWorkspace({
  initialClasses,
  initialQuota,
}: ClassesWorkspaceProps) {
  const [classes, setClasses] = useState<ClassItem[]>(initialClasses);
  const [quota, setQuota] = useState(initialQuota);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(
    initialClasses[0]?.id ?? null
  );
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Create class form
  const [newClassName, setNewClassName] = useState("");
  const [newClassBand, setNewClassBand] = useState("6.5");
  const [newClassDesc, setNewClassDesc] = useState("");
  const [creatingClass, setCreatingClass] = useState(false);
  const [classError, setClassError] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // Add student mode: manual multi-row OR bulk Excel paste
  const [addMode, setAddMode] = useState<"manual" | "excel">("manual");
  const [manualRows, setManualRows] = useState<
    Array<{ id: string; fullName: string; parentPhone: string; targetBand: string }>
  >([{ id: "row-1", fullName: "", parentPhone: "", targetBand: "6.5" }]);
  const [pasteText, setPasteText] = useState("");
  const [creatingStudents, setCreatingStudents] = useState(false);
  const [studentError, setStudentError] = useState<string | null>(null);
  const [recentCards, setRecentCards] = useState<ProvisionedStudentCard[]>([]);
  const [copiedZalo, setCopiedZalo] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId]
  );

  const parsedPreview = useMemo(
    () => parseExcelStudentPaste(pasteText),
    [pasteText]
  );

  // Auto-load students for the initially selected class on mount
  useEffect(() => {
    const firstId = initialClasses[0]?.id;
    if (firstId) {
      void loadStudents(firstId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadStudents(classId: string) {
    setSelectedClassId(classId);
    setLoadingStudents(true);
    setStudentError(null);
    setRecentCards([]);
    try {
      const res = await fetch(`/api/classes/${classId}/students`);
      const json = await res.json();
      if (json.ok) {
        setStudents(json.data.students ?? []);
      }
    } catch {
      setStudentError("Không thể tải danh sách học sinh.");
    } finally {
      setLoadingStudents(false);
    }
  }

  async function handleCreateClass(e: FormEvent) {
    e.preventDefault();
    setClassError(null);
    if (!newClassName.trim()) {
      setClassError("Vui lòng nhập tên lớp học.");
      return;
    }

    setCreatingClass(true);
    try {
      const parsedBand = newClassBand.trim() ? Number(newClassBand) : null;
      const res = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newClassName.trim(),
          targetBand: Number.isNaN(parsedBand) ? null : parsedBand,
          description: newClassDesc.trim() || null,
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        if (json.error?.code === "CLASS_LIMIT_REACHED") {
          setShowUpgradeModal(true);
        }
        setClassError(json.error?.messageVi || "Không thể tạo lớp học.");
        return;
      }

      const created: ClassItem = {
        ...json.data.class,
        student_count: 0,
      };
      setClasses((prev) => [created, ...prev]);
      setQuota((prev) => ({ ...prev, activeCount: prev.activeCount + 1 }));
      setNewClassName("");
      setNewClassDesc("");
      setSelectedClassId(created.id);
      setStudents([]);
    } catch {
      setClassError("Lỗi kết nối khi tạo lớp học.");
    } finally {
      setCreatingClass(false);
    }
  }

  function addManualRow() {
    setManualRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${prev.length + 1}`,
        fullName: "",
        parentPhone: "",
        targetBand: selectedClass?.target_band != null ? String(selectedClass.target_band) : "6.5",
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
    setManualRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== rowId) : prev));
  }

  const validManualStudents = useMemo(() => {
    return manualRows
      .filter((r) => r.fullName.trim().length > 0)
      .map((r) => {
        const parsedBand = r.targetBand.trim() ? Number(r.targetBand.replace(",", ".")) : null;
        return {
          fullName: r.fullName.trim(),
          parentPhone: r.parentPhone.trim() ? r.parentPhone.replace(/\s+/g, "") : null,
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

  async function submitStudentsPayload(
    payloadStudents: Array<{
      fullName: string;
      parentPhone?: string | null;
      targetBand?: number | null;
    }>,
    sourceMode: "manual" | "excel"
  ) {
    if (!selectedClass) return;
    setStudentError(null);

    if (payloadStudents.length === 0) {
      setStudentError(
        sourceMode === "manual"
          ? "Vui lòng nhập họ tên cho ít nhất 1 học sinh."
          : "Vui lòng dán ít nhất 1 dòng học sinh (Họ tên | SĐT phụ huynh | Band mục tiêu)."
      );
      return;
    }

    setCreatingStudents(true);
    try {
      const res = await fetch(`/api/classes/${selectedClass.id}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: payloadStudents }),
      });
      const json = await res.json();
      if (!json.ok) {
        setStudentError(json.error?.messageVi || "Không thể tạo học sinh.");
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
        setStudentError(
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

        setStudents((prev) => [
          ...prev,
          ...createdList.map((s) => ({
            id: s.id,
            username: s.username,
            full_name: s.fullName,
            parent_phone: s.parentPhone,
            target_band: s.targetBand,
            must_change_password: true,
            created_at: new Date().toISOString(),
          })),
        ]);

        setClasses((prev) =>
          prev.map((c) =>
            c.id === selectedClass.id
              ? { ...c, student_count: c.student_count + createdList.length }
              : c
          )
        );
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
                  selectedClass.target_band != null
                    ? String(selectedClass.target_band)
                    : "6.5",
              },
            ]);
          }
        }
      }
    } catch {
      setStudentError("Lỗi kết nối khi tạo tài khoản học sinh.");
    } finally {
      setCreatingStudents(false);
    }
  }

  async function handleBulkCreateStudents(e: FormEvent) {
    e.preventDefault();
    await submitStudentsPayload(parsedPreview.students, "excel");
  }

  async function handleManualCreateStudents(e: FormEvent) {
    e.preventDefault();
    await submitStudentsPayload(validManualStudents, "manual");
  }

  async function handleResetPassword(student: StudentItem) {
    if (!selectedClass) return;
    setResettingId(student.id);
    setStudentError(null);
    try {
      const res = await fetch(
        `/api/classes/${selectedClass.id}/students/${student.id}/reset-password`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!json.ok) {
        setStudentError(json.error?.messageVi || "Không thể đặt lại mật khẩu.");
        return;
      }

      setRecentCards([
        {
          fullName: json.data.fullName,
          username: json.data.username,
          temporaryPassword: json.data.temporaryPassword,
        },
      ]);
    } catch {
      setStudentError("Lỗi kết nối khi đặt lại mật khẩu.");
    } finally {
      setResettingId(null);
    }
  }

  async function handleCopyZalo() {
    if (!selectedClass || recentCards.length === 0) return;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://cograde.vn";
    const text = formatZaloAccountCards(
      selectedClass.name,
      `${origin}/login?tab=student`,
      recentCards
    );
    await navigator.clipboard.writeText(text);
    setCopiedZalo(true);
    setTimeout(() => setCopiedZalo(false), 2500);
  }

  return (
    <div className="space-y-8">
      {/* Top Bar: Quota Counter */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Quản lý Lớp học &amp; Tài khoản Học sinh
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Copy-paste trực tiếp danh sách từ Excel/Google Sheets để cấp tài khoản hàng loạt gửi nhóm Zalo lớp.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant={quota.hasUnlimited ? "emerald" : "secondary"}>
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {quota.hasUnlimited
              ? `${quota.activeCount} lớp (Không giới hạn)`
              : `${quota.activeCount} / ${quota.limit ?? 10} lớp (Gói Free)`}
          </Badge>
          {!quota.hasUnlimited && (
            <Link
              href="/dashboard/billing"
              className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-[var(--brand-on-primary)]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Nâng cấp Class Plus / Pro
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: Create Class + Class List */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tạo lớp học mới</CardTitle>
              <CardDescription>
                Mỗi lớp tự sinh mã lớp 6 ký tự và danh sách tài khoản học sinh riêng.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateClass} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Tên lớp học *
                  </label>
                  <input
                    type="text"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    placeholder="VD: IELTS 6.5 — Tối 3-5-7"
                    className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                      Band mục tiêu
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="9"
                      value={newClassBand}
                      onChange={(e) => setNewClassBand(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                      Ghi chú ngắn
                    </label>
                    <input
                      type="text"
                      value={newClassDesc}
                      onChange={(e) => setNewClassDesc(e.target.value)}
                      placeholder="Khóa K12"
                      className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                    />
                  </div>
                </div>
                {classError && (
                  <p className="text-xs font-medium text-red-600">{classError}</p>
                )}
                <Button type="submit" disabled={creatingClass} className="w-full">
                  {creatingClass ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Tạo lớp mới
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Danh sách lớp ({classes.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {classes.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)]">
                  Chưa có lớp nào. Hãy tạo lớp đầu tiên ở trên.
                </p>
              ) : (
                classes.map((cls) => {
                  const active = cls.id === selectedClassId;
                  return (
                    <div
                      key={cls.id}
                      className={`rounded-md border p-3 transition-colors ${
                        active
                          ? "border-[var(--brand-primary)] bg-[var(--bg-subtle)]"
                          : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => loadStudents(cls.id)}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[var(--ink-primary)]">
                            {cls.name}
                          </span>
                          <Badge variant="secondary">{cls.class_code}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          {cls.student_count} học sinh
                          {cls.target_band != null ? ` • Mục tiêu ${cls.target_band}` : ""}
                        </p>
                      </button>
                      <div className="mt-2.5 border-t border-[var(--border-hairline)] pt-2">
                        <Link
                          href={`/dashboard/classes/${cls.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-accent-ink)] hover:underline"
                        >
                          Xem chi tiết lớp &amp; lịch sử học sinh
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column: Bulk Excel Student Import + Student Table */}
        <div className="space-y-6 lg:col-span-8">
          {!selectedClass ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-[var(--ink-muted)]">
                Chọn một lớp bên trái để quản lý danh sách học sinh và cấp tài khoản.
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Thêm học sinh &amp; cấp tài khoản — {selectedClass.name}
                    </CardTitle>
                    <CardDescription>
                      Chọn nhập từng em (có thể thêm nhiều dòng cùng lúc) hoặc dán hàng loạt từ Excel/Google Sheets.
                    </CardDescription>
                  </div>
                  <Link
                    href={`/dashboard/classes/${selectedClass.id}`}
                    className="cg-pressable inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                  >
                    Chi tiết lớp &amp; lịch sử bài làm
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </CardHeader>
                <CardContent>
                  {/* Mode Switcher: Manual Multi-Row vs Bulk Excel */}
                  <div className="mb-4 inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAddMode("manual");
                        setStudentError(null);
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
                        setStudentError(null);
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

                  {addMode === "manual" ? (
                    <form onSubmit={handleManualCreateStudents} className="space-y-3">
                      <div className="space-y-2">
                        {manualRows.map((row, index) => (
                          <div
                            key={row.id}
                            className="grid grid-cols-1 gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-2.5 sm:grid-cols-12"
                          >
                            <div className="sm:col-span-5">
                              <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                                Họ và tên học sinh #{index + 1} *
                              </label>
                              <input
                                type="text"
                                value={row.fullName}
                                onChange={(e) =>
                                  updateManualRow(row.id, "fullName", e.target.value)
                                }
                                placeholder="VD: Nguyễn Minh Quân"
                                className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-[var(--ink-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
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
                                className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-[var(--ink-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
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
                                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-[var(--ink-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                                />
                              </div>
                              {manualRows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeManualRow(row.id)}
                                  title="Xóa dòng này"
                                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-red-300 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {studentError && (
                        <p className="text-xs font-medium text-red-600">
                          {studentError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
                          Tạo {validManualStudents.length || ""} tài khoản học sinh
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleBulkCreateStudents} className="space-y-3">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Dán trực tiếp từ Excel/Google Sheets theo cột:{" "}
                        <code className="rounded bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">
                          Họ tên | SĐT phụ huynh | Band mục tiêu
                        </code>{" "}
                        (mỗi học sinh 1 dòng).
                      </p>
                      <textarea
                        rows={5}
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                        placeholder={"Nguyễn Minh Quân | 0912345678 | 6.5\nTrần Gia Hân | 0987654321 | 7.0"}
                        className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono text-xs text-[var(--ink-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                      />

                      {parsedPreview.errors.length > 0 && (
                        <div className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
                          {parsedPreview.errors.map((err, i) => (
                            <p key={i}>{err}</p>
                          ))}
                        </div>
                      )}

                      {studentError && (
                        <p className="text-xs font-medium text-red-600">
                          {studentError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-[var(--ink-muted)]">
                          Nhận diện hợp lệ: <strong>{parsedPreview.students.length}</strong> học sinh
                        </span>
                        <Button
                          type="submit"
                          disabled={
                            creatingStudents || parsedPreview.students.length === 0
                          }
                        >
                          {creatingStudents ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          Tạo {parsedPreview.students.length || ""} tài khoản học sinh
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Newly provisioned credentials card with 1-click Copy for Zalo */}
                  {recentCards.length > 0 && (
                    <div className="mt-5 rounded-lg border border-emerald-300 bg-emerald-50/70 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-emerald-950">
                          Đã cấp {recentCards.length} tài khoản (Mật khẩu tạm chỉ hiện 1 lần)
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleCopyZalo}
                        >
                          {copiedZalo ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          {copiedZalo
                            ? "Đã copy gửi Zalo!"
                            : "Copy Thẻ Tài Khoản gửi Zalo"}
                        </Button>
                      </div>
                      <div className="mt-3 space-y-1.5 text-xs text-emerald-950">
                        {recentCards.map((c) => (
                          <div
                            key={c.username}
                            className="flex flex-wrap items-center justify-between gap-2 rounded bg-white/80 px-2.5 py-1.5 font-mono"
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
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Học sinh trong lớp ({students.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingStudents ? (
                    <div className="flex items-center gap-2 py-6 text-sm text-[var(--ink-muted)]">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Đang tải danh sách học sinh...
                    </div>
                  ) : students.length === 0 ? (
                    <p className="py-4 text-sm text-[var(--ink-muted)]">
                      Chưa có học sinh trong lớp này. Dán danh sách ở khung trên để tạo nhanh.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-[var(--border-hairline)] text-xs uppercase text-[var(--ink-muted)]">
                          <tr>
                            <th className="py-2 pr-3">Họ tên</th>
                            <th className="py-2 pr-3">Tên đăng nhập</th>
                            <th className="py-2 pr-3">SĐT Phụ huynh</th>
                            <th className="py-2 pr-3">Mục tiêu</th>
                            <th className="py-2 text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-hairline)]">
                          {students.map((st) => (
                            <tr key={st.id}>
                              <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">
                                <Link
                                  href={`/dashboard/classes/${selectedClass.id}?student=${st.id}`}
                                  className="hover:text-[var(--brand-accent-ink)] hover:underline"
                                >
                                  {st.full_name}
                                </Link>
                              </td>
                              <td className="py-2.5 pr-3 font-mono text-xs text-[var(--ink-secondary)]">
                                {st.username}
                              </td>
                              <td className="py-2.5 pr-3 text-xs text-[var(--ink-secondary)]">
                                {st.parent_phone || "—"}
                              </td>
                              <td className="py-2.5 pr-3 text-xs">
                                {st.target_band != null ? (
                                  <Badge variant="secondary">
                                    Band {st.target_band}
                                  </Badge>
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td className="py-2.5 text-right">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={resettingId === st.id}
                                  onClick={() => handleResetPassword(st)}
                                >
                                  {resettingId === st.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <KeyRound className="h-3.5 w-3.5" />
                                  )}
                                  Reset MK
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Upgrade Popup when CLASS_LIMIT_REACHED */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                  Đã đạt hạn mức lớp gói Miễn phí
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  Nâng cấp lên <strong>Class Plus (99k/tháng)</strong> hoặc{" "}
                  <strong>Giáo Viên Pro (299k/tháng)</strong> để mở khóa không giới hạn lớp học và cộng thêm 250 lượt chấm AI.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowUpgradeModal(false)}
              >
                Để sau
              </Button>
              <Link
                href="/dashboard/billing"
                className="cg-pressable inline-flex min-h-[40px] items-center rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
              >
                Xem gói nâng cấp VietQR
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
