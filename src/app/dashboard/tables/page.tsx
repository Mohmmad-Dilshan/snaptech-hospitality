import Link from "next/link";
import { TABLE_STATES } from "@/config/app";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { TABLE_STATE_META } from "@/modules/tables/types";

export default function TablesPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Tables & Floors"
      subtitle="Floor layout, capacity, live table states, and QR assignments."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/tables"
    >
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">Table State Model</h2>
          <p className="mt-1 text-sm text-muted">
            Every dining table is scoped to an outlet and tracks one of five operational states.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {TABLE_STATES.map((state) => {
            const meta = TABLE_STATE_META[state];
            return (
              <span
                key={state}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            );
          })}
        </div>

        <div className="rounded-xl border border-dashed border-border bg-white/50 px-5 py-10 text-center">
          <p className="text-sm font-medium text-foreground">No floors or tables configured yet</p>
          <p className="mt-1 text-xs text-muted">
            Connect PostgreSQL via migration <code>0002_phase2_qr_menu_tables.sql</code> to add real
            tables and link them to QR codes.
          </p>
          <Link
            href="/dashboard/qr"
            className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-dark"
          >
            Generate table QR →
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
