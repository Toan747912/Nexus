export default function LearningLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-32 rounded bg-muted" />
          <div className="h-7 w-64 rounded bg-muted" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-lg bg-muted" />
          <div className="h-9 w-28 rounded-lg bg-muted" />
        </div>
      </div>
      <div className="h-28 rounded-2xl border bg-card/60" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-44 rounded-2xl border bg-card/60" />
        <div className="h-44 rounded-2xl border bg-card/60" />
      </div>
    </div>
  );
}