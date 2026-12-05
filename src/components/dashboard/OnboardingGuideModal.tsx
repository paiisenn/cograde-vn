"use client";

import { useCallback, useEffect, useState } from "react";
import { HelpCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "cograde_teacher_spotlight_tour_v2";

interface TourStep {
  target: string;
  title: string;
  description: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="tour-guide-btn"]',
    title: "Hướng dẫn nhanh",
    description:
      "Bấm nút này bất cứ lúc nào để mở lại hướng dẫn chỉ từng khu vực trên CoGrade.",
  },
  {
    target: '[data-tour="tour-classes-card"]',
    title: "Quản lý Lớp & Học sinh",
    description:
      "Tạo lớp mới, thêm học sinh bằng tay hoặc dán từ Excel, rồi bấm vào chi tiết từng lớp để xem lịch sử nộp bài của từng em.",
  },
  {
    target: '[data-tour="tour-credits-card"]',
    title: "Lượt chấm AI & Gói dịch vụ",
    description:
      "Theo dõi số lượt chấm AI 4 Agents còn lại và bấm Nạp thêm lượt để chọn gói 149k hoặc Pro 299k.",
  },
  {
    target: '[data-tour="tour-grade-btn"]',
    title: "Bàn duyệt bài 30 giây",
    description:
      "Mở nhanh bài nộp mới nhất (hoặc bản Demo) để chỉnh điểm, duyệt nhận xét 4 màu và xuất Thẻ Zalo 4:5 gửi phụ huynh.",
  },
  {
    target: '[data-tour="tour-assignments-section"]',
    title: "Giao đề bài & Phòng thi",
    description:
      "Tạo đề IELTS Writing Task 1 / Task 2 gắn theo lớp, bật chống copy-paste & chuyển tab rồi copy link gửi vào nhóm Zalo.",
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PADDING = 8;
const POPOVER_WIDTH = 316;
const POPOVER_EST_HEIGHT = 176;

export function OnboardingGuideModal() {
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0]!;

  const measureTarget = useCallback(
    (shouldScroll: boolean) => {
      if (typeof window === "undefined") return;
      setViewport({ width: window.innerWidth, height: window.innerHeight });

      const el = document.querySelector<HTMLElement>(currentStep.target);
      if (!el) {
        setRect(null);
        return;
      }

      if (shouldScroll) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }

      const updateRect = () => {
        const box = el.getBoundingClientRect();
        setRect({
          top: box.top - PADDING,
          left: box.left - PADDING,
          width: box.width + PADDING * 2,
          height: box.height + PADDING * 2,
        });
      };

      updateRect();
      if (shouldScroll) {
        window.setTimeout(updateRect, 320);
      }
    },
    [currentStep.target]
  );

  // Auto-open on first visit
  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(STORAGE_KEY);
      if (!seen) {
        const timer = window.setTimeout(() => setOpen(true), 450);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // localStorage unavailable
    }
    return undefined;
  }, []);

  // Track target element position on step change, scroll, resize, Escape
  useEffect(() => {
    if (!open) return;
    measureTarget(true);

    const handleReposition = () => measureTarget(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        markSeenAndClose();
      } else if (e.key === "ArrowRight") {
        setStepIndex((prev) =>
          prev < TOUR_STEPS.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === "ArrowLeft") {
        setStepIndex((prev) => (prev > 0 ? prev - 1 : prev));
      }
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, stepIndex, measureTarget]);

  function markSeenAndClose() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  }

  function handleReopen() {
    setStepIndex(0);
    setOpen(true);
  }

  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Calculate smart popover coordinates (responsive width for narrow phones)
  const popoverWidth = Math.min(POPOVER_WIDTH, Math.max(260, viewport.width - 32));
  let popoverTop = viewport.height / 2 - POPOVER_EST_HEIGHT / 2;
  let popoverLeft = viewport.width / 2 - popoverWidth / 2;
  let placement: "bottom" | "top" = "bottom";
  let arrowLeft = popoverWidth / 2;

  if (rect) {
    const bottomSafe = viewport.width < 768 ? 84 : 24;
    const spaceBelow = viewport.height - bottomSafe - (rect.top + rect.height);
    if (spaceBelow < POPOVER_EST_HEIGHT + 16 && rect.top > POPOVER_EST_HEIGHT + 24) {
      placement = "top";
      popoverTop = Math.max(16, rect.top - POPOVER_EST_HEIGHT - 14);
    } else {
      placement = "bottom";
      popoverTop = Math.min(
        viewport.height - POPOVER_EST_HEIGHT - bottomSafe,
        rect.top + rect.height + 14
      );
    }

    const targetCenterX = rect.left + rect.width / 2;
    popoverLeft = Math.max(
      16,
      Math.min(viewport.width - popoverWidth - 16, targetCenterX - popoverWidth / 2)
    );
    arrowLeft = Math.max(
      24,
      Math.min(popoverWidth - 24, targetCenterX - popoverLeft)
    );
  }

  return (
    <>
      <button
        type="button"
        data-tour="tour-guide-btn"
        onClick={handleReopen}
        className="cg-pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
      >
        <HelpCircle
          className="h-4 w-4 text-[var(--brand-accent-ink)]"
          aria-hidden="true"
        />
        Hướng dẫn nhanh
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn sử dụng CoGrade"
          className="fixed inset-0 z-[100]"
        >
          {/* Clickable backdrop layer to block background clicks */}
          <div
            className="fixed inset-0"
            onClick={markSeenAndClose}
            aria-hidden="true"
          />

          {/* Spotlight Cutout Ring */}
          {rect ? (
            <div
              className="pointer-events-none fixed rounded-xl border-2 border-dashed border-white/95 transition-all duration-300 ease-out"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.68)",
              }}
            />
          ) : (
            <div className="pointer-events-none fixed inset-0 bg-slate-900/68" />
          )}

          {/* Anchored Popover Tooltip with directional arrow */}
          <div
            className="fixed z-[101] rounded-2xl bg-white p-4 text-slate-900 shadow-2xl ring-1 ring-slate-200 transition-all duration-300 ease-out"
            style={{
              top: popoverTop,
              left: popoverLeft,
              width: popoverWidth,
            }}
          >
            {/* Pointer Arrow */}
            {rect && (
              <div
                aria-hidden="true"
                className={`absolute h-3 w-3 rotate-45 bg-white ${
                  placement === "bottom"
                    ? "-top-1.5 border-l border-t border-slate-200"
                    : "-bottom-1.5 border-b border-r border-slate-200"
                }`}
                style={{ left: arrowLeft - 6 }}
              />
            )}

            <p className="text-sm font-bold text-slate-900">
              {currentStep.title}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {currentStep.description}
            </p>

            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="tabular-score text-xs font-semibold text-slate-500">
                {stepIndex + 1}/{TOUR_STEPS.length}
              </span>

              <div className="flex items-center gap-1.5">
                {stepIndex > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  >
                    Trước
                  </Button>
                )}

                {isLast ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={markSeenAndClose}
                    className="min-w-[68px]"
                  >
                    OK
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      setStepIndex((i) =>
                        Math.min(TOUR_STEPS.length - 1, i + 1)
                      )
                    }
                  >
                    Tiếp theo
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Floating Circular Close Button (clears mobile bottom tab bar) */}
          <button
            type="button"
            onClick={markSeenAndClose}
            aria-label="Đóng hướng dẫn"
            className="fixed bottom-20 right-4 z-[102] flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-slate-900/75 text-white shadow-lg backdrop-blur-sm transition-transform hover:scale-105 hover:bg-slate-900 md:bottom-6 md:right-6"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </>
  );
}
