"use client";

import { useRef, useState } from "react";
import { Check, Copy, Download, Loader2 } from "lucide-react";
import type { GradingResult } from "@/lib/schemas/grading";
import {
  sanitizeBrandColor,
  sanitizeBrandLogoUrl,
  slugifyStudentFilename,
} from "@/lib/report/public-report";
import { Button } from "@/components/ui/button";

interface ZaloParentCardProps {
  studentName: string;
  teacherBrandName: string;
  brandColor?: string;
  brandLogoUrl?: string | null;
  submittedDateVi: string;
  grading: GradingResult;
  compactPreview?: boolean;
}

/**
 * White-Label 100% Zalo Parent Report Card (4:5 ratio: 540x675 DOM -> 1080x1350 PNG @ 2x).
 * - Perf Layer P4: Dynamically imports `html-to-image` only on export click.
 * - Security Layer 1: Validates brandColor hex & HTTPS brandLogoUrl.
 * - Strictly ZERO "AI", "Bot", "Tự động", or "CoGrade" strings inside the exported card.
 */
export function ZaloParentCard({
  studentName,
  teacherBrandName,
  brandColor,
  brandLogoUrl,
  submittedDateVi,
  grading,
  compactPreview = false,
}: ZaloParentCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [exporting, setExporting] = useState<"copy" | "download" | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const safeColor = sanitizeBrandColor(brandColor);
  const safeLogo = sanitizeBrandLogoUrl(brandLogoUrl);
  const initialLetter =
    teacherBrandName.trim().charAt(0).toUpperCase() || "L";
  const { criteria, overallBand, parentReportCard, taskType, wordCount } =
    grading;

  function triggerDownload(dataUrl: string) {
    const link = document.createElement("a");
    link.download = `Phieu-Danh-Gia-IELTS-${slugifyStudentFilename(studentName)}.png`;
    link.href = dataUrl;
    link.click();
  }

  async function handleCopyImage() {
    if (!cardRef.current) return;
    setExporting("copy");
    setFeedback(null);
    try {
      const { toBlob, toPng } = await import("html-to-image");
      const blob = await toBlob(cardRef.current, {
        pixelRatio: 2,
        width: 540,
        cacheBust: true,
        backgroundColor: "#FFFFFF",
      });

      if (
        blob &&
        typeof navigator !== "undefined" &&
        navigator.clipboard?.write &&
        typeof ClipboardItem !== "undefined"
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setFeedback(
          "Đã copy ảnh vào bộ nhớ tạm. Hãy bấm Ctrl+V trực tiếp trong khung chat Zalo."
        );
      } else {
        const dataUrl = await toPng(cardRef.current, {
          pixelRatio: 2,
          width: 540,
          cacheBust: true,
          backgroundColor: "#FFFFFF",
        });
        triggerDownload(dataUrl);
        setFeedback(
          "Trình duyệt không hỗ trợ copy ảnh trực tiếp — đã tự động tải file PNG (1080×1350) về máy."
        );
      }
    } catch {
      setFeedback(
        "Không thể xuất ảnh lúc này. Vui lòng thử bấm nút Tải ảnh PNG."
      );
    } finally {
      setExporting(null);
    }
  }

  async function handleDownloadPng() {
    if (!cardRef.current) return;
    setExporting("download");
    setFeedback(null);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        width: 540,
        cacheBust: true,
        backgroundColor: "#FFFFFF",
      });
      triggerDownload(dataUrl);
      setFeedback("Đã tải ảnh PNG độ phân giải 1080×1350px.");
    } catch {
      setFeedback("Không thể tải ảnh lúc này. Vui lòng thử lại.");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Export Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="emerald"
          disabled={exporting !== null}
          onClick={handleCopyImage}
          className="flex-1"
        >
          {exporting === "copy" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : feedback?.startsWith("Đã copy") ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          Copy ảnh gửi Zalo phụ huynh
        </Button>

        <Button
          variant="outline"
          disabled={exporting !== null}
          onClick={handleDownloadPng}
        >
          {exporting === "download" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          Tải ảnh PNG (1080×1350)
        </Button>
      </div>

      {feedback && (
        <p
          role="status"
          className="rounded-md border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--brand-accent-ink)]"
        >
          {feedback}
        </p>
      )}

      {/* Horizontal-safe frame hosting the exact 540x675 export DOM node */}
      <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 sm:p-4">
        <div
          ref={cardRef}
          style={{ width: "540px", minHeight: "675px" }}
          className={
            compactPreview
              ? "mx-auto flex flex-col justify-between overflow-hidden rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A]"
              : "mx-auto flex flex-col justify-between overflow-hidden rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] shadow-sm"
          }
        >
          {/* 1. White-Label Brand Header */}
          <div>
            <div
              style={{ backgroundColor: safeColor }}
              className="flex items-center justify-between gap-4 px-6 py-5 text-white"
            >
              <div className="flex min-w-0 items-center gap-3">
                {safeLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={safeLogo}
                    alt={teacherBrandName}
                    className="h-11 w-11 shrink-0 rounded-full border border-white/25 object-cover"
                  />
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-base font-bold text-white">
                    {initialLetter}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-base font-bold leading-tight">
                    {teacherBrandName}
                  </p>
                  <p className="mt-0.5 text-xs text-white/80">
                    Báo cáo tiến độ học tập IELTS Writing
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-[11px] font-semibold text-white/90">
                  Phiếu đánh giá
                </p>
                <p className="tabular-score mt-0.5 text-xs text-white/75">
                  {submittedDateVi}
                </p>
              </div>
            </div>

            {/* 2. Student Identity & Overall Band */}
            <div className="border-b border-[#E2E8F0] px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    Học viên
                  </p>
                  <h2 className="mt-1 line-clamp-2 break-words text-xl font-bold leading-snug text-[#0F172A]">
                    {studentName}
                  </h2>
                  <p className="tabular-score mt-1.5 text-xs font-medium text-[#475569]">
                    {taskType === "TASK_1"
                      ? "IELTS Writing Task 1"
                      : "IELTS Writing Task 2"}{" "}
                    ({wordCount} từ)
                  </p>
                </div>

                <div className="shrink-0 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-center">
                  <p className="text-[11px] font-semibold text-[#065F46]">
                    Overall Band
                  </p>
                  <p className="tabular-score mt-0.5 text-3xl font-bold leading-none text-[#059669]">
                    {overallBand.toFixed(1)}
                  </p>
                </div>
              </div>

              {/* 4 Criterion Scores */}
              <div className="tabular-score mt-5 grid grid-cols-4 gap-2.5 text-center">
                {[
                  {
                    label: taskType === "TASK_1" ? "TA" : "TR",
                    score: criteria.tr.band,
                  },
                  { label: "CC", score: criteria.cc.band },
                  { label: "LR", score: criteria.lr.band },
                  { label: "GRA", score: criteria.gra.band },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-2"
                  >
                    <p className="text-[11px] font-medium text-[#64748B]">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#0F172A]">
                      {item.score.toFixed(1)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Three Vietnamese Parent Feedback Blocks */}
            <div className="space-y-4 px-6 py-5">
              <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <p className="text-xs font-bold text-[#0F172A]">
                  Thái độ và chuyên cần
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                  {parentReportCard.studentAttitudeVi}
                </p>
              </div>

              <div className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] p-3.5">
                <p className="text-xs font-bold text-[#065F46]">
                  Điểm sáng hôm nay
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#064E3B]">
                  {parentReportCard.keyStrengthVi}
                </p>
              </div>

              <div className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3.5">
                <p className="text-xs font-bold text-[#78350F]">
                  Mục tiêu tuần tới
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#78350F]">
                  {parentReportCard.nextWeekFocusVi}
                </p>
              </div>
            </div>
          </div>

          {/* 4. Clean Academic Footer (Zero AI/Bot/CoGrade branding) */}
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5">
            <p className="text-xs leading-relaxed text-[#64748B]">
              Chi tiết từng lỗi ngữ pháp, từ vựng và bài mẫu nâng điểm đã được
              gửi qua link bài chữa riêng cho em học sinh.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
