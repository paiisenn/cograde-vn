import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SpeakingRoomClient } from "@/components/speaking/SpeakingRoomClient";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type { SpeakingPart } from "@/lib/speaking/speaking-schema";

export default async function SpeakingRoomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const admin = createAdminSupabaseClient();
  let taskData: {
    slug: string;
    part: SpeakingPart;
    title: string;
    promptText: string;
    cueCardBullets: string[];
    prepSeconds: number;
    maxRecordSeconds: number;
  } | null = null;

  if (admin && slug) {
    const { data: task } = await admin
      .from("speaking_tasks")
      .select(
        "part, title, prompt_text, cue_card_bullets, prep_seconds, max_record_seconds, share_slug, is_active"
      )
      .eq("share_slug", slug)
      .maybeSingle();

    if (task && task.is_active) {
      taskData = {
        slug: String(task.share_slug),
        part:
          task.part === "PART_1" || task.part === "PART_3"
            ? task.part
            : "PART_2",
        title: String(task.title),
        promptText: String(task.prompt_text),
        cueCardBullets: Array.isArray(task.cue_card_bullets)
          ? task.cue_card_bullets.map((b) => String(b))
          : [],
        prepSeconds: Number(task.prep_seconds ?? 60),
        maxRecordSeconds: Number(task.max_record_seconds ?? 120),
      };
    }
  }

  let initialStudentName = "";
  const { user } = await getAuthenticatedUser();
  if (user?.user_metadata?.full_name) {
    initialStudentName = String(user.user_metadata.full_name);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="student" />
      <main
        id="main-content"
        className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8"
      >
        {!taskData ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
            <h1 className="text-lg font-bold text-[var(--ink-primary)]">
              Không tìm thấy bài thi IELTS Speaking
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Đường dẫn không tồn tại hoặc giáo viên đã đóng bài tập này.
            </p>
            <Link
              href="/student/dashboard"
              className="cg-pressable mt-5 inline-flex min-h-[42px] items-center rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
            >
              Về Cổng Học sinh
            </Link>
          </div>
        ) : (
          <SpeakingRoomClient
            slug={taskData.slug}
            part={taskData.part}
            title={taskData.title}
            promptText={taskData.promptText}
            cueCardBullets={taskData.cueCardBullets}
            prepSeconds={taskData.prepSeconds}
            maxRecordSeconds={taskData.maxRecordSeconds}
            initialStudentName={initialStudentName}
          />
        )}
      </main>
    </div>
  );
}
