"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  FolderPlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Target,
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

export interface ClassItem {
  id: string;
  name: string;
  class_code: string;
  target_band: number | null;
  description: string | null;
  is_archived: boolean;
  student_count: number;
  assignment_count?: number;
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
  const router = useRouter();
  const [classes, setClasses] = useState<ClassItem[]>(initialClasses);
  const [quota, setQuota] = useState(initialQuota);
  const [searchQuery, setSearchQuery] = useState("");

  // Create class modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newClassBand, setNewClassBand] = useState("6.5");
  const [newClassDesc, setNewClassDesc] = useState("");
  const [creatingClass, setCreatingClass] = useState(false);
  const [classError, setClassError] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.class_code.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q)
    );
  }, [classes, searchQuery]);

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
          setShowCreateModal(false);
          setShowUpgradeModal(true);
        }
        setClassError(json.error?.messageVi || "Không thể tạo lớp học.");
        return;
      }

      const created: ClassItem = {
        ...json.data.class,
        student_count: 0,
        assignment_count: 0,
      };
      setClasses((prev) => [created, ...prev]);
      setQuota((prev) => ({ ...prev, activeCount: prev.activeCount + 1 }));
      setNewClassName("");
      setNewClassDesc("");
      setShowCreateModal(false);
      // Go straight into the newly created class workspace
      router.push(`/dashboard/classes/${created.id}`);
    } catch {
      setClassError("Lỗi kết nối khi tạo lớp học.");
    } finally {
      setCreatingClass(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Top Bar: Title + Quota + Create Class CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Danh sách Lớp học ({classes.length})
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Chọn một lớp để vào không gian quản lý học sinh, giao đề bài và theo dõi lịch sử chấm điểm của từng em.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant={quota.hasUnlimited ? "emerald" : "secondary"}>
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {quota.hasUnlimited
              ? `${quota.activeCount} lớp (Không giới hạn)`
              : `${quota.activeCount} / ${quota.limit ?? 10} lớp`}
          </Badge>

          {!quota.hasUnlimited && (
            <Link
              href="/dashboard/billing"
              className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--brand-accent-ink)]" aria-hidden="true" />
              Nâng cấp gói
            </Link>
          )}

          <Button
            type="button"
            onClick={() => {
              setClassError(null);
              setShowCreateModal(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo lớp học mới
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      {classes.length > 0 && (
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm lớp theo tên, mã lớp hoặc ghi chú..."
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--ink-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
          />
        </div>
      )}

      {/* Class Card Grid */}
      {classes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <FolderPlus className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base font-bold text-[var(--ink-primary)]">
              Bạn chưa có lớp học nào
            </h2>
            <p className="mt-1 max-w-md text-sm text-[var(--ink-secondary)]">
              Tạo lớp đầu tiên để thêm học sinh (nhập tay hoặc dán Excel), giao đề IELTS Writing và theo dõi tiến độ từng em.
            </p>
            <Button
              type="button"
              className="mt-5"
              onClick={() => setShowCreateModal(true)}
            >
              <Plus className="h-4 w-4" />
              Tạo lớp học đầu tiên
            </Button>
          </CardContent>
        </Card>
      ) : filteredClasses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-hairline)] py-12 text-center text-sm text-[var(--ink-muted)]">
          Không tìm thấy lớp nào khớp với &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredClasses.map((cls) => (
            <Link
              key={cls.id}
              href={`/dashboard/classes/${cls.id}`}
              className="group block rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 transition-all hover:border-[var(--brand-primary)] hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-[var(--ink-primary)] group-hover:text-[var(--brand-accent-ink)]">
                    {cls.name}
                  </h2>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[var(--ink-muted)]">
                    {cls.description || "Lớp luyện thi IELTS Writing"}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0 font-mono">
                  {cls.class_code}
                </Badge>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 text-center">
                <div>
                  <div className="flex items-center justify-center gap-1 text-[11px] text-[var(--ink-muted)]">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    Sĩ số
                  </div>
                  <p className="tabular-score mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
                    {cls.student_count}
                  </p>
                </div>
                <div className="border-x border-[var(--border-hairline)]">
                  <div className="flex items-center justify-center gap-1 text-[11px] text-[var(--ink-muted)]">
                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                    Đề giao
                  </div>
                  <p className="tabular-score mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
                    {cls.assignment_count ?? 0}
                  </p>
                </div>
                <div>
                  <div className="flex items-center justify-center gap-1 text-[11px] text-[var(--ink-muted)]">
                    <Target className="h-3 w-3" aria-hidden="true" />
                    Mục tiêu
                  </div>
                  <p className="tabular-score mt-0.5 text-sm font-bold text-[var(--brand-accent-ink)]">
                    {cls.target_band != null ? cls.target_band.toFixed(1) : "—"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]">
                <span>Mở không gian lớp học</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Class Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-class-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <Card className="w-full max-w-md shadow-2xl">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle id="create-class-modal-title" className="text-lg">
                  Tạo lớp học mới
                </CardTitle>
                <CardDescription>
                  Hệ thống tự sinh mã lớp 6 ký tự và chuyển thẳng vào không gian lớp để bạn thêm học sinh.
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Đóng"
                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateClass} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Tên lớp học *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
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
                      placeholder="Khóa K14"
                      className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                    />
                  </div>
                </div>

                {classError && (
                  <p className="text-xs font-medium text-red-600">{classError}</p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateModal(false)}
                  >
                    Hủy
                  </Button>
                  <Button type="submit" disabled={creatingClass}>
                    {creatingClass ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Tạo lớp &amp; Mở ngay
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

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
                  Nâng cấp lên <strong>Gói Nạp Lẻ 149k</strong> hoặc{" "}
                  <strong>Giáo Viên Pro (299k/tháng)</strong> để mở thêm lớp học và lượt chấm AI.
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
                Xem gói nâng cấp
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
