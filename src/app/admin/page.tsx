import {
  DashboardShell,
  type SidebarNavItem,
} from "@/components/dashboard/dashboard-shell";
import { formatINR } from "@/lib/money";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

const ADMIN_NAV_ITEMS: readonly SidebarNavItem[] = [
  { label: "Platform Overview", href: "/admin" },
  { label: "Organizations", href: "/admin", badge: "P1" },
  { label: "Subscription Plans", href: "/admin", badge: "P1" },
  { label: "Invoices & Payments", href: "/admin", badge: "P4" },
  { label: "Feature Flags", href: "/admin", badge: "P4" },
  { label: "Audit Logs", href: "/admin", badge: "P1" },
  { label: "Platform Settings", href: "/admin", badge: "P1" },
];

export default function AdminPage() {
  return (
    <DashboardShell
      sectionLabel="Super Admin"
      title="Platform Control Panel"
      subtitle="Restricted to SnapTech Digital platform administrators (no fabricated KPIs)."
      navItems={ADMIN_NAV_ITEMS}
      activeHref="/admin"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["Total Organizations", "Active Trials", "MRR", "Open Tickets"].map((label) => (
            <div key={label} className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs font-medium text-muted">{label}</p>
              <p className="mt-2 text-2xl font-semibold text-foreground">—</p>
              <p className="mt-1 text-xs text-muted">Awaiting live tenant data</p>
            </div>
          ))}
        </div>

        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">
              Proposed Subscription Plan Hypotheses
            </h2>
            <span className="text-xs text-muted">Unvalidated · stored in integer paise</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted">
                <tr>
                  <th className="py-2.5 pr-4">Plan</th>
                  <th className="py-2.5 pr-4">Monthly</th>
                  <th className="py-2.5 pr-4">Outlets</th>
                  <th className="py-2.5 pr-4">Staff</th>
                  <th className="py-2.5">QR Codes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {DEFAULT_PLAN_DEFINITIONS.map((plan) => (
                  <tr key={plan.code}>
                    <td className="py-3 pr-4 font-medium text-foreground">{plan.name}</td>
                    <td className="py-3 pr-4 text-foreground">
                      {formatINR(plan.monthlyPriceMinorUnits)}
                    </td>
                    <td className="py-3 pr-4 text-muted">{plan.maxOutlets}</td>
                    <td className="py-3 pr-4 text-muted">{plan.maxStaff}</td>
                    <td className="py-3 text-muted">{plan.maxQrCodes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
