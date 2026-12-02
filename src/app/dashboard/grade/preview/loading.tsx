export default function GradeStudioLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <div className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="h-[70vh] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-7" />
        <div className="h-[70vh] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-5" />
      </div>
    </div>
  );
}
