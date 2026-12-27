export function AdminLoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading admin view"
      className="space-y-5"
    >
      <div className="h-1 w-full overflow-hidden rounded-full bg-surface-subtle">
        <div className="h-full w-2/5 rounded-full bg-primary/70 animate-pulse" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 animate-pulse">
        {["k1", "k2", "k3", "k4", "k5", "k6"].map((id) => (
          <div key={id} className="surface-card rounded-2xl p-4 space-y-2.5">
            <div className="h-3 w-16 rounded bg-surface-subtle" />
            <div className="h-7 w-12 rounded-lg bg-surface-subtle" />
          </div>
        ))}
      </div>

      <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-3 animate-pulse">
        <div className="flex items-center justify-between gap-3">
          <div className="h-5 w-44 rounded-lg bg-surface-subtle" />
          <div className="h-8 w-24 rounded-xl bg-surface-subtle" />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {["c1", "c2", "c3", "c4"].map((id) => (
            <div key={id} className="h-24 rounded-2xl bg-surface-subtle" />
          ))}
        </div>
      </div>
    </div>
  );
}
