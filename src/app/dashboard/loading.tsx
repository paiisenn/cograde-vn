export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <div className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-10 w-64 rounded-md bg-[var(--bg-subtle)]" />
        <div className="grid gap-5 md:grid-cols-3">
          <div className="h-32 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
          <div className="h-32 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
          <div className="h-32 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
        </div>
        <div className="h-64 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      </div>
    </div>
  );
}
