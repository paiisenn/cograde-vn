"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CreditCard,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type HeaderRole = "guest" | "teacher" | "student" | "parent";

interface SiteHeaderProps {
  role?: HeaderRole;
}

const TEACHER_NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Tổng quan",
    shortLabel: "Tổng quan",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/classes",
    label: "Lớp học",
    shortLabel: "Lớp học",
    icon: Users,
  },
  {
    href: "/dashboard/grade/preview",
    label: "Duyệt 30s (Demo)",
    shortLabel: "Duyệt 30s",
    icon: BookOpen,
  },
  {
    href: "/dashboard/billing",
    label: "Nạp lượt & Gói",
    shortLabel: "Nạp gói",
    icon: CreditCard,
  },
] as const;

const GUEST_NAV_ITEMS = [
  { href: "/#cham-thu", label: "Chấm thử 30s" },
  { href: "/#quy-trinh", label: "Quy trình" },
  { href: "/#bang-gia", label: "Bảng giá" },
] as const;

function resolveHeaderRole(
  pathname: string,
  explicitRole?: HeaderRole
): HeaderRole {
  if (explicitRole) return explicitRole;
  if (pathname.startsWith("/dashboard")) return "teacher";
  if (pathname.startsWith("/student") || pathname.startsWith("/exam"))
    return "student";
  if (pathname.startsWith("/report")) return "parent";
  return "guest";
}

export function SiteHeader({ role }: SiteHeaderProps) {
  const pathname = usePathname() || "/";
  const activeRole = resolveHeaderRole(pathname, role);
  const isExamRoute = pathname.startsWith("/exam");

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-[var(--brand-primary)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--brand-on-primary)]"
      >
        Chuyển tới nội dung chính
      </a>

      <header className="sticky top-0 z-50 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm md:h-16">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
          {/* Logo only on the left */}
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-md"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-[var(--brand-primary)] text-xs font-bold tracking-tight text-[var(--brand-on-primary)]">
              CG
            </span>
            <span className="text-base font-bold tracking-tight text-[var(--ink-primary)]">
              CoGrade<span className="text-[var(--brand-accent)]">.vn</span>
            </span>
          </Link>

          {activeRole === "guest" && (
            <>
              <nav
                aria-label="Điều hướng chính"
                className="hidden items-center gap-7 md:flex"
              >
                {GUEST_NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-primary)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="cg-pressable inline-flex min-h-[40px] items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] sm:min-h-[44px] sm:px-4 sm:text-sm"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/dashboard"
                  className="cg-pressable inline-flex min-h-[40px] items-center justify-center rounded-md bg-[var(--brand-primary)] px-3 text-xs font-semibold text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)] sm:min-h-[44px] sm:px-4 sm:text-sm"
                >
                  <span className="sm:hidden">Giáo viên</span>
                  <span className="hidden sm:inline">Dành cho Giáo viên</span>
                </Link>
              </div>
            </>
          )}

          {activeRole === "teacher" && (
            <div className="flex min-w-0 items-center gap-2">
              {/* Desktop horizontal nav (hidden on mobile -> moved to Bottom Tab Bar) */}
              <nav
                aria-label="Điều hướng Giáo viên"
                className="hidden items-center gap-1 md:flex"
              >
                {TEACHER_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "cg-pressable inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-md px-3.5 text-sm font-medium",
                        isActive
                          ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <form action="/api/auth/signout" method="POST" className="shrink-0">
                <button
                  type="submit"
                  title="Đăng xuất tài khoản Giáo viên"
                  className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Đăng xuất</span>
                </button>
              </form>
            </div>
          )}

          {activeRole === "student" && (
            <div className="flex items-center gap-2">
              {isExamRoute ? (
                <>
                  <Badge variant="secondary" className="hidden sm:inline-flex">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-[var(--brand-accent)]"
                      aria-hidden="true"
                    />
                    Giám sát chống gian lận
                  </Badge>
                  <Badge variant="default" className="text-[11px] sm:text-xs">
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sm:hidden">Phòng thi</span>
                    <span className="hidden sm:inline">
                      Phòng thi IELTS Writing trực tuyến
                    </span>
                  </Badge>
                </>
              ) : (
                <>
                  <Link
                    href="/student/dashboard"
                    className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-3 text-xs font-semibold text-[var(--brand-on-primary)] sm:min-h-[44px] sm:px-4 sm:text-sm"
                  >
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    <span>Cổng Học sinh</span>
                  </Link>
                  <form action="/api/auth/signout" method="POST" className="shrink-0">
                    <button
                      type="submit"
                      title="Đăng xuất tài khoản Học sinh"
                      className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:px-3"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Đăng xuất</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {activeRole === "parent" && (
            <div className="flex items-center gap-2">
              <Badge variant="emerald" className="text-[11px] sm:text-xs">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sm:hidden">Phiếu kết quả</span>
                <span className="hidden sm:inline">
                  Phiếu đánh giá kết quả bài viết
                </span>
              </Badge>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Bottom Tab Bar for Teacher Workspace (< 768px) */}
      {activeRole === "teacher" && (
        <nav
          data-mobile-bottom-nav
          aria-label="Điều hướng di động Giáo viên"
          className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
        >
          <div className="grid grid-cols-4">
            {TEACHER_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "cg-pressable flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors",
                    isActive
                      ? "text-[var(--brand-accent-ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                      isActive ? "bg-[var(--brand-accent-soft)]" : "bg-transparent"
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="truncate">{item.shortLabel}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
