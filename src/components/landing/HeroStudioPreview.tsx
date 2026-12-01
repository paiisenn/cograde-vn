"use client";

import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface SampleAnnotation {
  id: string;
  type: "GRAMMAR_ERROR" | "VOCAB_UPGRADE" | "COHERENCE_TIP" | "PRAISE";
  labelVi: string;
  exactQuote: string;
  suggestion: string;
  explanationVi: string;
}

const SAMPLE_ANNOTATIONS: SampleAnnotation[] = [
  {
    id: "a1",
    type: "GRAMMAR_ERROR",
    labelVi: "Lỗi ngữ pháp",
    exactQuote: "governments has to invest",
    suggestion: "governments have to invest",
    explanationVi:
      "Chủ ngữ số nhiều 'governments' phải đi với động từ 'have', không chia 'has'.",
  },
  {
    id: "a2",
    type: "VOCAB_UPGRADE",
    labelVi: "Nâng cấp từ vựng",
    exactQuote: "very big problem",
    suggestion: "pressing environmental challenge",
    explanationVi:
      "Thay cụm 'very big problem' (Band 5.5) bằng collocation học thuật tự nhiên ở mức Band 7.0.",
  },
  {
    id: "a3",
    type: "COHERENCE_TIP",
    labelVi: "Mạch liên kết",
    exactQuote: "Also, people should use buses",
    suggestion: "Furthermore, commuters should be incentivised to adopt public transit",
    explanationVi:
      "Tránh mở đầu câu bằng 'Also,' trong văn phong học thuật; nối trực tiếp với luận điểm đầu tư hạ tầng.",
  },
  {
    id: "a4",
    type: "PRAISE",
    labelVi: "Điểm sáng",
    exactQuote: "curb urban carbon emissions effectively",
    suggestion: "Giữ nguyên cụm từ này",
    explanationVi:
      "Collocation chính xác và tự nhiên ở mức Band 7.5+, thể hiện vốn từ chủ đề Môi trường tốt.",
  },
];

const HIGHLIGHT_CLASS: Record<SampleAnnotation["type"], string> = {
  GRAMMAR_ERROR: "hl-grammar",
  VOCAB_UPGRADE: "hl-vocab",
  COHERENCE_TIP: "hl-coherence",
  PRAISE: "hl-praise",
};

const BADGE_VARIANT: Record<
  SampleAnnotation["type"],
  "grammar" | "vocab" | "coherence" | "praise"
> = {
  GRAMMAR_ERROR: "grammar",
  VOCAB_UPGRADE: "vocab",
  COHERENCE_TIP: "coherence",
  PRAISE: "praise",
};

export function HeroStudioPreview() {
  const [activeTab, setActiveTab] = useState<"studio" | "zalo">("studio");
  const [selectedId, setSelectedId] = useState<string>("a1");
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const selected =
    SAMPLE_ANNOTATIONS.find((item) => item.id === selectedId) ??
    SAMPLE_ANNOTATIONS[0]!;

  function renderMark(id: string) {
    const item = SAMPLE_ANNOTATIONS.find((a) => a.id === id);
    if (!item) return null;
    if (dismissedIds.includes(id)) {
      return <span>{item.exactQuote}</span>;
    }
    const isSelected = selectedId === id;
    return (
      <button
        type="button"
        onClick={() => setSelectedId(id)}
        className={cn(
          "inline rounded-sm px-0.5 text-left transition-colors duration-150",
          HIGHLIGHT_CLASS[item.type],
          isSelected && "ring-2 ring-[var(--brand-primary)] ring-offset-1"
        )}
      >
        {item.exactQuote}
      </button>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {/* Top workspace bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
            Nguyễn Minh Quân — Lớp IELTS Intensive K14
          </p>
          <p className="tabular-score text-xs text-[var(--ink-muted)]">
            Task 2 (278 từ)
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chế độ xem trước sản phẩm"
          className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "studio"}
            onClick={() => setActiveTab("studio")}
            className={cn(
              "cg-pressable rounded-sm px-3 py-1.5 text-xs font-semibold",
              activeTab === "studio"
                ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            )}
          >
            Bàn duyệt 30 giây
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "zalo"}
            onClick={() => setActiveTab("zalo")}
            className={cn(
              "cg-pressable rounded-sm px-3 py-1.5 text-xs font-semibold",
              activeTab === "zalo"
                ? "bg-[var(--brand-accent)] text-[var(--brand-on-accent)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            )}
          >
            Thẻ Zalo 4:5
          </button>
        </div>
      </div>

      {activeTab === "studio" ? (
        <div className="p-5 sm:p-6">
          {/* Score strip */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div className="flex items-baseline gap-2.5">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                Overall Band
              </span>
              <span className="tabular-score text-2xl font-bold text-[var(--brand-accent)]">
                6.5
              </span>
            </div>
            <div className="tabular-score flex items-center gap-3 text-xs font-medium text-[var(--ink-secondary)]">
              <span>TR 6.5</span>
              <span>CC 6.0</span>
              <span>LR 6.5</span>
              <span>GRA 6.5</span>
            </div>
          </div>

          {/* Interactive Essay Sample in Source Serif 4 */}
          <p className="essay-canvas">
            In many rapidly growing cities, traffic congestion has become a{" "}
            {renderMark("a2")} that directly threatens public health. To solve
            this issue, {renderMark("a1")} heavily in electric rail networks.{" "}
            {renderMark("a3")} every day so that local authorities can{" "}
            {renderMark("a4")} over the next decade.
          </p>

          {/* Active Teacher Annotation Bar */}
          <div className="mt-5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant={BADGE_VARIANT[selected.type]}>
                {selected.labelVi}
              </Badge>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDismissedIds((prev) =>
                      prev.filter((x) => x !== selected.id)
                    )
                  }
                  className="cg-pressable inline-flex items-center gap-1 rounded-sm border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-accent-ink)]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Giữ
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("zalo")}
                  className="cg-pressable inline-flex items-center gap-1 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Xem thẻ Zalo
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDismissedIds((prev) =>
                      prev.includes(selected.id) ? prev : [...prev, selected.id]
                    )
                  }
                  className="cg-pressable inline-flex items-center gap-1 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Bỏ qua
                </button>
              </div>
            </div>

            <p className="mt-2.5 text-sm font-medium text-[var(--ink-primary)]">
              <span className="line-through opacity-65">
                {selected.exactQuote}
              </span>{" "}
              <span className="text-[var(--brand-accent-ink)]">
                {selected.suggestion}
              </span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {selected.explanationVi}
            </p>
          </div>
        </div>
      ) : (
        /* White-Label 4:5 Zalo Parent Card Preview — Zero "AI/Bot" words */
        <div className="bg-[var(--bg-canvas)] p-5 sm:p-6">
          <div className="mx-auto max-w-md overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between bg-[var(--bg-ink-panel)] px-5 py-4 text-[var(--ink-on-dark)]">
              <div>
                <p className="text-sm font-bold">Lớp IELTS Cô Mai Anh</p>
                <p className="text-xs text-[var(--ink-on-dark-muted)]">
                  Phiếu đánh giá Writing
                </p>
              </div>
              <span className="tabular-score rounded-sm bg-[var(--brand-accent)] px-2.5 py-1 text-sm font-bold text-[var(--brand-on-accent)]">
                Band 6.5
              </span>
            </div>

            <div className="space-y-3 p-5 text-sm">
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <span className="font-semibold text-[var(--ink-primary)]">
                  Nguyễn Minh Quân
                </span>
                <span className="tabular-score text-xs text-[var(--ink-muted)]">
                  TR 6.5 / CC 6.0 / LR 6.5 / GRA 6.5
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--ink-primary)]">
                  Thái độ và chuyên cần
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Em hoàn thành đủ 278 từ trong 38 phút, chia bố cục rõ ràng và
                  nộp bài đúng hạn của lớp.
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--ink-primary)]">
                  Điểm sáng hôm nay
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Em nắm chắc yêu cầu đề bài và sử dụng tốt cụm từ học thuật chủ
                  đề Môi trường.
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--ink-primary)]">
                  Mục tiêu tuần tới
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Rà soát lỗi chia động từ số ít/số nhiều và thay thế các từ nối
                  đơn giản đầu câu.
                </p>
              </div>

              <p className="border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--ink-muted)]">
                Chi tiết từng lỗi ngữ pháp và bài mẫu nâng điểm đã được lưu
                trong tài khoản học sinh của em.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
