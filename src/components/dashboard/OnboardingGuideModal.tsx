"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  HelpCircle,
  Share2,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "cograde_teacher_onboarding_v2_done";

const GUIDE_STEPS = [
  {
    step: 1,
    title: "Tạo lớp & Thêm học sinh (Thủ công hoặc dán Excel)",
    description:
      "Vào mục Lớp học, tạo lớp mới rồi thêm học sinh bằng tay (1 hoặc nhiều dòng) hoặc copy-paste thẳng từ Excel. Hệ thống tự tạo username + mật khẩu tạm để bạn copy 1 chạm gửi nhóm Zalo lớp.",
    icon: Users,
    ctaLabel: "Đi tới Quản lý Lớp học",
    ctaHref: "/dashboard/classes",
  },
  {
    step: 2,
    title: "Giao đề IELTS Writing & Phòng thi chống gian lận",
    description:
      "Ngay tại Tổng quan, tạo đề Task 1 hoặc Task 2, chọn lớp và bật chế độ chống copy-paste / chuyển tab. Học sinh đăng nhập Cổng Học sinh hoặc bấm link đề để làm bài.",
    icon: FileText,
    ctaLabel: null,
    ctaHref: null,
  },
  {
    step: 3,
    title: "Xem chi tiết lớp & lịch sử từng học sinh",
    description:
      "Nhấn vào từng lớp để vào trang Chi tiết lớp. Bạn sẽ thấy danh sách toàn bộ học sinh, bấm vào từng em để xem lịch sử làm bài, bài chưa nộp, điểm Band và cảnh báo chống gian lận.",
    icon: CheckCircle2,
    ctaLabel: "Xem danh sách lớp",
    ctaHref: "/dashboard/classes",
  },
  {
    step: 4,
    title: "AI 4 Agents chấm nháp & Giáo viên duyệt 30 giây",
    description:
      "Mở bài nộp thật của học sinh để chạy AI chấm nháp 4 tiêu chí TR/CC/LR/GRA chuẩn IDP/BC, chỉnh điểm/nhận xét trực tiếp trong 30 giây và bấm Duyệt & Lưu.",
    icon: BookOpen,
    ctaLabel: "Xem thử bàn duyệt 30s (Demo)",
    ctaHref: "/dashboard/grade/preview",
  },
  {
    step: 5,
    title: "Xuất Thẻ Phụ Huynh Zalo 4:5 (White-Label)",
    description:
      "Sau khi duyệt bài, tải ngay ảnh Thẻ Phụ Huynh 1080×1350px sắc nét mang tên thương hiệu lớp của bạn hoặc gửi link báo cáo công khai (đã ẩn toàn bộ SĐT & thông tin nhạy cảm).",
    icon: Share2,
    ctaLabel: "Xem mẫu Báo cáo Phụ huynh",
    ctaHref: "/report/demo",
  },
] as const;

export function OnboardingGuideModal() {
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(STORAGE_KEY);
      if (!seen) {
        setOpen(true);
      }
    } catch {
      // localStorage unavailable
    }
  }, []);

  function markSeenAndClose() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
  }

  function handleReopen() {
    setStepIndex(0);
    setOpen(true);
  }

  const current = GUIDE_STEPS[stepIndex] ?? GUIDE_STEPS[0]!;
  const Icon = current.icon;
  const isLast = stepIndex === GUIDE_STEPS.length - 1;

  return (
    <>
      <button
        type="button"
        onClick={handleReopen}
        className="cg-pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
      >
        <HelpCircle className="h-4 w-4 text-[var(--brand-accent-ink)]" aria-hidden="true" />
        Hướng dẫn nhanh
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboarding-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-lg rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            {/* Top row */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-primary)] text-[var(--brand-on-primary)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent-ink)]">
                    Hướng dẫn bắt đầu • Bước {current.step}/{GUIDE_STEPS.length}
                  </p>
                  <h2
                    id="onboarding-guide-title"
                    className="text-base font-bold text-[var(--ink-primary)]"
                  >
                    {current.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={markSeenAndClose}
                aria-label="Đóng hướng dẫn"
                className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step progress dots */}
            <div className="mt-4 flex gap-1.5">
              {GUIDE_STEPS.map((s, idx) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  aria-label={`Bước ${s.step}`}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    idx <= stepIndex
                      ? "bg-[var(--brand-primary)]"
                      : "bg-[var(--border-hairline)]"
                  }`}
                />
              ))}
            </div>

            {/* Body */}
            <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {current.description}
            </p>

            {current.ctaHref && current.ctaLabel && (
              <div className="mt-4">
                <Link
                  href={current.ctaHref}
                  onClick={markSeenAndClose}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-accent-ink)] underline underline-offset-4 hover:opacity-80"
                >
                  {current.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}

            {/* Footer buttons */}
            <div className="mt-6 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={markSeenAndClose}
                className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                Bỏ qua
              </button>

              <div className="flex items-center gap-2">
                {stepIndex > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Trước
                  </Button>
                )}

                {isLast ? (
                  <Button type="button" size="sm" onClick={markSeenAndClose}>
                    Bắt đầu sử dụng
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      setStepIndex((i) => Math.min(GUIDE_STEPS.length - 1, i + 1))
                    }
                  >
                    Tiếp theo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
