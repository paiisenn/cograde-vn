export default function ClassesLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <div className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-9 w-56 rounded-md bg-[var(--bg-subtle)]" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-96 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-4" />
          <div className="h-96 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-8" />
        </div>
      </div>
    </div>
  );
}
