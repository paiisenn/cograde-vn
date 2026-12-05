"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  FileUp,
  FolderOpen,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  IELTS_PROMPT_BANK,
  filterPromptBank,
} from "@/lib/prompts/ielts-prompt-bank";

export interface SelectedPromptPayload {
  title: string;
  taskType: "TASK_1" | "TASK_2";
  promptText: string;
  recommendedMinutes: number;
}

interface SavedPromptRow {
  id: string;
  title: string;
  task_type: "TASK_1" | "TASK_2";
  topic: string;
  prompt_text: string;
  source_type: "manual" | "pdf" | "docx" | "image" | "txt" | "assignment";
  source_filename: string | null;
  created_at: string;
}

interface PromptBankPickerProps {
  onSelectPrompt: (payload: SelectedPromptPayload) => void;
}

export function PromptBankPicker({ onSelectPrompt }: PromptBankPickerProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<"curated" | "library" | "upload">(
    "curated"
  );
  const [taskFilter, setTaskFilter] = useState<"ALL" | "TASK_1" | "TASK_2">(
    "ALL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);

  // Teacher personal library
  const [libraryPrompts, setLibraryPrompts] = useState<SavedPromptRow[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [libraryLoaded, setLibraryLoaded] = useState(false);

  // Upload / OCR state
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const curatedList = useMemo(
    () => filterPromptBank({ taskType: taskFilter, query: searchQuery }),
    [taskFilter, searchQuery]
  );

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return libraryPrompts.filter((item) => {
      if (taskFilter !== "ALL" && item.task_type !== taskFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.prompt_text.toLowerCase().includes(q)
      );
    });
  }, [libraryPrompts, taskFilter, searchQuery]);

  async function fetchLibrary() {
    setLoadingLibrary(true);
    try {
      const res = await fetch("/api/prompts");
      const json = (await res.json()) as {
        ok: boolean;
        data?: { prompts: SavedPromptRow[] };
      };
      if (json.ok && json.data) {
        setLibraryPrompts(json.data.prompts);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingLibrary(false);
      setLibraryLoaded(true);
    }
  }

  useEffect(() => {
    if (expanded && activeTab === "library" && !libraryLoaded) {
      void fetchLibrary();
    }
  }, [expanded, activeTab, libraryLoaded]);

  function handlePick(id: string, payload: SelectedPromptPayload) {
    onSelectPrompt(payload);
    setPickedId(id);
    setTimeout(() => setPickedId(null), 1800);
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadSuccess(null);
    setExtracting(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("saveToLibrary", saveToLibrary ? "true" : "false");

      const res = await fetch("/api/prompts/extract", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: {
          extracted: {
            title: string;
            taskType: "TASK_1" | "TASK_2";
            topic: string;
            promptText: string;
          };
          savedPrompt: SavedPromptRow | null;
        };
        error?: { messageVi?: string };
      };

      if (!res.ok || !json.ok || !json.data) {
        setUploadError(
          json.error?.messageVi || "Không thể trích xuất đề từ file này."
        );
        return;
      }

      const { extracted, savedPrompt } = json.data;
      onSelectPrompt({
        title: extracted.title,
        taskType: extracted.taskType,
        promptText: extracted.promptText,
        recommendedMinutes: extracted.taskType === "TASK_1" ? 20 : 40,
      });

      if (savedPrompt) {
        setLibraryPrompts((prev) => [savedPrompt, ...prev]);
        setUploadSuccess(
          `Đã trích xuất "${extracted.title}" và lưu vào Kho tài liệu của bạn.`
        );
      } else {
        setUploadSuccess(
          `Đã trích xuất "${extracted.title}" và điền tự động vào form giao bài.`
        );
      }
    } catch {
      setUploadError("Lỗi kết nối khi tải file lên.");
    } finally {
      setExtracting(false);
      e.target.value = "";
    }
  }

  async function handleDeleteSaved(id: string) {
    try {
      const res = await fetch(`/api/prompts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setLibraryPrompts((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      // ignore
    }
  }

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
      >
        <span className="inline-flex items-center gap-2">
          <Sparkles
            className="h-4 w-4 text-[var(--brand-accent-ink)]"
            aria-hidden="true"
          />
          <span>
            Chọn nhanh từ Ngân hàng {IELTS_PROMPT_BANK.length} đề mẫu, Kho tài liệu hoặc tải PDF/DOCX/Ảnh
          </span>
        </span>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
        )}
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-[var(--border-hairline)] p-3.5">
          {/* 3-Tab Switcher */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("curated")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "curated"
                  ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                  : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
              Đề mẫu CoGrade ({IELTS_PROMPT_BANK.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("library")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "library"
                  ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                  : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Kho tài liệu của tôi
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "upload"
                  ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                  : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
              Tải PDF / DOCX / Ảnh
            </button>
          </div>

          {/* Filter & Search Bar for Tab 1 & Tab 2 */}
          {activeTab !== "upload" && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px] font-semibold">
                {(["ALL", "TASK_2", "TASK_1"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTaskFilter(t)}
                    className={`rounded px-2 py-1 ${
                      taskFilter === t
                        ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    {t === "ALL" ? "Tất cả" : t === "TASK_1" ? "Task 1" : "Task 2"}
                  </button>
                ))}
              </div>
              <div className="relative min-w-[180px] flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo chủ đề (Education, Line Graph...)"
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-2.5 text-xs"
                />
              </div>
            </div>
          )}

          {/* TAB 1: Curated 24 IELTS Prompts */}
          {activeTab === "curated" && (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {curatedList.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--ink-muted)]">
                  Không có đề mẫu nào khớp từ khóa.
                </p>
              ) : (
                curatedList.map((item) => {
                  const isPicked = pickedId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary">
                            {item.taskType === "TASK_1" ? "Task 1" : "Task 2"}
                          </Badge>
                          <span className="font-semibold text-[var(--ink-primary)]">
                            {item.title}
                          </span>
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            · {item.topic}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] text-[var(--ink-secondary)]">
                          {item.promptText}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant={isPicked ? "default" : "outline"}
                        className="shrink-0"
                        onClick={() =>
                          handlePick(item.id, {
                            title: item.title,
                            taskType: item.taskType,
                            promptText: item.promptText,
                            recommendedMinutes: item.recommendedMinutes,
                          })
                        }
                      >
                        {isPicked ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Đã điền
                          </>
                        ) : (
                          "Chọn"
                        )}
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: Teacher's Saved Document Library & Past Assignments */}
          {activeTab === "library" && (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {loadingLibrary ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--ink-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tải kho tài liệu đề...
                </div>
              ) : filteredLibrary.length === 0 ? (
                <div className="rounded-md border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] py-5 text-center text-xs text-[var(--ink-muted)]">
                  Chưa có đề nào trong Kho tài liệu của bạn. Hãy chuyển sang tab{" "}
                  <strong>Tải PDF / DOCX / Ảnh</strong> để nhập đề của riêng bạn!
                </div>
              ) : (
                filteredLibrary.map((item) => {
                  const isPicked = pickedId === item.id;
                  const canDelete = item.source_type !== "assignment";
                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary">
                            {item.task_type === "TASK_1" ? "Task 1" : "Task 2"}
                          </Badge>
                          <span className="font-semibold text-[var(--ink-primary)]">
                            {item.title}
                          </span>
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            · {item.topic}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] text-[var(--ink-secondary)]">
                          {item.prompt_text}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant={isPicked ? "default" : "outline"}
                          onClick={() =>
                            handlePick(item.id, {
                              title: item.title,
                              taskType: item.task_type,
                              promptText: item.prompt_text,
                              recommendedMinutes:
                                item.task_type === "TASK_1" ? 20 : 40,
                            })
                          }
                        >
                          {isPicked ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Đã điền
                            </>
                          ) : (
                            "Chọn"
                          )}
                        </Button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSaved(item.id)}
                            title="Xóa khỏi kho tài liệu"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-red-300 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: Upload & OCR PDF / DOCX / Image */}
          {activeTab === "upload" && (
            <div className="space-y-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-xs text-[var(--ink-secondary)]">
                Tải file đề <strong>.DOCX</strong>, <strong>.TXT</strong> (trích xuất tức thì 0ms), hoặc{" "}
                <strong>.PDF / Ảnh chụp đề (.PNG, .JPG, .WebP)</strong> (OCR tự động bằng AI, tối đa 5MB).
              </p>

              <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                <input
                  type="checkbox"
                  checked={saveToLibrary}
                  onChange={(e) => setSaveToLibrary(e.target.checked)}
                />
                Tự động lưu vào Kho tài liệu của tôi để tái sử dụng cho lớp khác
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/50 px-4 py-5 text-center transition-colors hover:border-[var(--brand-primary)]">
                {extracting ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang đọc &amp; trích xuất đề bài...
                  </div>
                ) : (
                  <>
                    <FileUp className="h-6 w-6 text-[var(--ink-muted)]" />
                    <span className="mt-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                      Chọn file PDF, DOCX, TXT hoặc Ảnh chụp đề
                    </span>
                    <span className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      Tối đa 5MB · Tự động điền Tiêu đề, Task 1/2 và Nội dung đề
                    </span>
                  </>
                )}
                <input
                  type="file"
                  disabled={extracting}
                  accept=".pdf,.docx,.txt,image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              {uploadError && (
                <p className="text-xs font-medium text-red-600">{uploadError}</p>
              )}
              {uploadSuccess && (
                <p className="text-xs font-medium text-emerald-700">
                  ✓ {uploadSuccess}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
