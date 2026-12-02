export default function StudentDashboardLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <div className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-9 w-52 rounded-md bg-[var(--bg-subtle)]" />
        <div className="h-44 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
        <div className="h-64 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      </div>
    </div>
  );
}
