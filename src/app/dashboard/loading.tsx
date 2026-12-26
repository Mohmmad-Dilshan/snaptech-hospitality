export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 lg:pl-72">
      <div className="mx-auto max-w-6xl space-y-5 animate-pulse">
        <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-2.5">
          <div className="h-5 w-28 rounded-full bg-surface-subtle" />
          <div className="h-7 w-48 rounded-lg bg-surface-subtle" />
          <div className="h-3.5 w-36 rounded bg-surface-subtle" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {["k1", "k2", "k3", "k4"].map((id) => (
            <div key={id} className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="h-9 w-9 rounded-xl bg-surface-subtle" />
              <div className="space-y-1.5">
                <div className="h-7 w-12 rounded bg-surface-subtle" />
                <div className="h-3 w-20 rounded bg-surface-subtle" />
              </div>
            </div>
          ))}
        </div>

        <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="h-5 w-40 rounded bg-surface-subtle" />
          <div className="h-12 w-full rounded-xl bg-surface-subtle" />
          <div className="h-12 w-full rounded-xl bg-surface-subtle" />
          <div className="h-12 w-full rounded-xl bg-surface-subtle" />
        </div>
      </div>
    </div>
  );
}
