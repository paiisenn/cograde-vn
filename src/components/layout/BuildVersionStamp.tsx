export function BuildVersionStamp() {
  const version = process.env.NEXT_PUBLIC_APP_VERSION || "V3.3";
  const sha = process.env.NEXT_PUBLIC_BUILD_SHA || "local";
  const rawTime = process.env.NEXT_PUBLIC_BUILD_TIME || "";

  let formattedTime = "dev";
  if (rawTime) {
    try {
      const date = new Date(rawTime);
      formattedTime = new Intl.DateTimeFormat("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour12: false,
      }).format(date);
    } catch {
      formattedTime = rawTime;
    }
  }

  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 py-2.5 text-center text-[11px] text-[var(--ink-muted)] mb-16 md:mb-0">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-0.5 px-4">
        <span className="font-semibold text-[var(--ink-secondary)]">
          CoGrade.vn {version}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono">#{sha}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-score">
          Cập nhật: {formattedTime} (GMT+7)
        </span>
      </div>
    </footer>
  );
}
