import { PortalHeader } from "@/components/shared/portal-header";

export default function AdminPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader
        title="Super Admin Dashboard"
        subtitle="SnapTech Digital platform control shell — restricted to platform administrators in Phase 1."
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <div className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">No organizations connected yet</h2>
          <p className="mt-2 text-sm text-muted">
            This portal will manage tenant organizations, subscription plans, entitlements,
            platform settings, and audit logs without fabricating revenue or tenant metrics.
          </p>
        </div>
      </main>
    </div>
  );
}
