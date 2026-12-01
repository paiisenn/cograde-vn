import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { LoginAuthCard } from "@/components/auth/LoginAuthCard";

export const metadata: Metadata = {
  title: "Đăng nhập — CoGrade.vn",
  description:
    "Đăng nhập tài khoản Giáo viên IELTS hoặc Cổng Học sinh do giáo viên cấp trên CoGrade.vn.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="guest" />

      <main
        id="main-content"
        className="mx-auto flex min-h-[calc(100vh-64px)] max-w-7xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8"
      >
        <Suspense
          fallback={
            <div className="h-[460px] w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8" />
          }
        >
          <LoginAuthCard />
        </Suspense>
      </main>
    </div>
  );
}
