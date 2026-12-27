export function AdminLoadingState() {
  return (
    <div className="min-h-screen flex bg-background overflow-x-clip">
      <aside className="hidden h-screen w-64 shrink-0 border-r border-border bg-surface lg:flex lg:flex-col p-4 space-y-4">
        <div className="h-10 w-36 rounded-xl bg-surface-subtle animate-pulse" />
        <div className="space-y-2 pt-3">
          {["n1", "n2", "n3", "n4", "n5", "n6"].map((id) => (
            <div key={id} className="h-9 w-full rounded-xl bg-surface-subtle animate-pulse" />
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="glass-nav h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="space-y-1.5">
            <div className="h-4 w-40 rounded-lg bg-surface-subtle animate-pulse" />
            <div className="hidden sm:block h-3 w-64 rounded bg-surface-subtle animate-pulse" />
          </div>
          <div className="h-9 w-28 rounded-xl bg-surface-subtle animate-pulse" />
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8 space-y-5 animate-pulse">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {["k1", "k2", "k3", "k4", "k5", "k6"].map((id) => (
              <div key={id} className="surface-card rounded-2xl p-4 space-y-2.5">
                <div className="h-3 w-16 rounded bg-surface-subtle" />
                <div className="h-7 w-12 rounded-lg bg-surface-subtle" />
              </div>
            ))}
          </div>

          <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="h-5 w-44 rounded-lg bg-surface-subtle" />
            <div className="grid gap-3 md:grid-cols-2">
              {["c1", "c2", "c3", "c4"].map((id) => (
                <div key={id} className="h-28 rounded-2xl bg-surface-subtle" />
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
