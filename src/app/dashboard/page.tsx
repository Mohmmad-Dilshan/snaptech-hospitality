import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function DashboardPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Business Dashboard"
      subtitle="Tenant-isolated operations portal — live data appears after Supabase sign-in."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["Today's Revenue", "Total Orders", "Pending Orders", "QR Scans"].map((label) => (
            <div key={label} className="glass-card rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">{label}</p>
              <p className="mt-2 text-2xl font-semibold text-foreground">—</p>
              <p className="mt-1 text-xs text-muted">Connect database for live data</p>
            </div>
          ))}
        </div>

        <section className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-semibold text-foreground">No active organization loaded</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Zero fabricated revenue, orders, or customer analytics are shown. You can already test
            the real local <strong>QR Engine</strong> and <strong>Onboarding Wizard</strong> while
            developing offline.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/dashboard/qr"
              className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Open QR Engine
            </Link>
            <Link
              href="/onboarding"
              className="rounded-xl border border-border bg-white/75 px-4 py-2 text-sm font-medium text-foreground hover:bg-white"
            >
              Try onboarding flow
            </Link>
            <Link
              href="/dashboard/menu"
              className="rounded-xl border border-border bg-white/60 px-4 py-2 text-sm font-medium text-foreground hover:bg-white"
            >
              Digital Menu
            </Link>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
