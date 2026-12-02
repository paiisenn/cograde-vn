"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const PUBLIC_PREFETCH_ROUTES = ["/", "/login", "/report/demo"] as const;
const TEACHER_PREFETCH_ROUTES = [
  "/dashboard",
  "/dashboard/classes",
  "/dashboard/grade/preview",
  "/dashboard/billing",
] as const;

/**
 * Perf Layer P3: Staggered Idle Client Prefetcher
 * Waits 1800ms after initial paint so it never competes with first-load bandwidth,
 * then staggers `router.prefetch` by 300ms for instant 0-10ms SPA-like transitions.
 */
export function IdleRoutePrefetcher() {
  const router = useRouter();
  const pathname = usePathname() || "/";

  useEffect(() => {
    const targets = pathname.startsWith("/dashboard")
      ? TEACHER_PREFETCH_ROUTES
      : PUBLIC_PREFETCH_ROUTES;

    const filtered = targets.filter((route) => route !== pathname);
    const timers: Array<ReturnType<typeof setTimeout>> = [];

    const startTimer = setTimeout(() => {
      filtered.forEach((route, index) => {
        const t = setTimeout(() => {
          router.prefetch(route);
        }, index * 300);
        timers.push(t);
      });
    }, 1800);

    return () => {
      clearTimeout(startTimer);
      timers.forEach((t) => clearTimeout(t));
    };
  }, [pathname, router]);

  return null;
}
