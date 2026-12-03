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
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/dashboard/classes", label: "Lớp học", icon: Users },
  { href: "/dashboard/grade/preview", label: "Bàn duyệt bài 30s", icon: BookOpen },
  { href: "/dashboard/billing", label: "Nạp lượt & Gói", icon: CreditCard },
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

      <header className="sticky top-0 z-50 h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo only on the left — zero pageTitle clutter per UI spec */}
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-md"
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

              <div className="flex items-center gap-2.5">
                <Link
                  href="/login"
                  className="cg-pressable inline-flex min-h-[44px] items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/dashboard"
                  className="cg-pressable inline-flex min-h-[44px] items-center justify-center rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)]"
                >
                  Dành cho Giáo viên
                </Link>
              </div>
            </>
          )}

          {activeRole === "teacher" && (
            <div className="flex min-w-0 items-center gap-2">
              <nav
                aria-label="Điều hướng Giáo viên"
                className="flex items-center gap-1 overflow-x-auto"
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
                  <span className="hidden sm:inline">Đăng xuất</span>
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
                  <Badge variant="default">
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                    Phòng thi IELTS Writing trực tuyến
                  </Badge>
                </>
              ) : (
                <>
                  <Link
                    href="/student/dashboard"
                    className="cg-pressable inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
                  >
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    <span>Cổng Học sinh</span>
                  </Link>
                  <form action="/api/auth/signout" method="POST" className="shrink-0">
                    <button
                      type="submit"
                      title="Đăng xuất tài khoản Học sinh"
                      className="cg-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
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
              <Badge variant="emerald">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                Phiếu đánh giá kết quả bài viết
              </Badge>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
