import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium leading-none",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--brand-primary)] text-[var(--brand-on-primary)]",
        secondary:
          "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]",
        outline:
          "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]",
        emerald:
          "border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent-ink)]",
        grammar:
          "border-[var(--hl-grammar-border)] bg-[var(--hl-grammar-bg)] text-[var(--hl-grammar-ink)]",
        vocab:
          "border-[var(--hl-vocab-border)] bg-[var(--hl-vocab-bg)] text-[var(--hl-vocab-ink)]",
        coherence:
          "border-[var(--hl-coherence-border)] bg-[var(--hl-coherence-bg)] text-[var(--hl-coherence-ink)]",
        praise:
          "border-[var(--hl-praise-border)] bg-[var(--hl-praise-bg)] text-[var(--hl-praise-ink)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
