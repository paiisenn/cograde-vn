import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

export default async function TeacherDashboardPage() {
  const { user, role } = await getAuthenticatedUser();

  if (!user) {
    redirect("/login?redirect=/dashboard");
  }
  if (role === "student") {
    redirect("/student/dashboard");
  }

  let teacherProfile: {
    display_name: string;
    credits_remaining: number;
    plan_tier: string;
    payment_code: string;
  } | null = null;

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from("teachers")
      .select("display_name, credits_remaining, plan_tier, payment_code")
      .eq("id", user.id)
      .maybeSingle();

    if (data) {
      teacherProfile = data as {
        display_name: string;
        credits_remaining: number;
        plan_tier: string;
        payment_code: string;
      };
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="teacher" />

      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {teacherProfile?.display_name || "Bàn làm việc Giáo viên"}
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Đã đăng nhập: {user.email}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="emerald">Supabase Cloud Live</Badge>
            <form action="/api/auth/signout" method="POST">
              <button
                type="submit"
                className="cg-pressable inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Đăng xuất
              </button>
            </form>
          </div>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardDescription>Lượt chấm còn lại</CardDescription>
              <CardTitle className="tabular-score text-3xl">
                {teacherProfile?.credits_remaining ?? 15} lượt
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[var(--ink-muted)]">
              Tự động tặng 15 lượt miễn phí qua trigger Supabase khi đăng ký.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Gói hiện tại</CardDescription>
              <CardTitle className="text-2xl">
                {teacherProfile?.plan_tier === "pro"
                  ? "Giáo Viên Pro"
                  : teacherProfile?.plan_tier === "class_plus"
                    ? "Class Plus"
                    : "Gói Khởi Đầu (Free)"}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[var(--ink-muted)]">
              Hạn mức gói Free: tối đa 10 lớp học đang hoạt động.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Mã chuyển khoản VietQR</CardDescription>
              <CardTitle className="tabular-score text-2xl">
                {teacherProfile?.payment_code ?? "Đang đồng bộ..."}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[var(--ink-muted)]">
              Dùng để đối soát tự động qua Webhook SePay (GĐ 4).
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Trạng thái triển khai
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Xác thực Giáo viên, phân quyền Middleware và kết nối bảng{" "}
            <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs">
              public.teachers
            </code>{" "}
            trên Supabase PostgreSQL đã hoạt động. Các phân hệ Lớp học, Bàn
            duyệt bài 30s và Nạp lượt VietQR sẽ được nối tiếp ở GĐ 1–4.
          </p>
          <div className="mt-4">
            <Link
              href="/"
              className="text-sm font-semibold text-[var(--ink-primary)] underline underline-offset-4"
            >
              Quay về trang chủ
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
