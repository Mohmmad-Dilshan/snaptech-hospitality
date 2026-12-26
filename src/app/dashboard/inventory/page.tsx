import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

const RULES = [
  "Every stock adjustment is recorded with a complete audit trail.",
  "Quantities stay protected from accidental negative deductions.",
  "Low-stock alerts trigger automatically when supplies hit your reorder threshold.",
  "Corrections use clear reversal entries so inventory counts remain accurate.",
];

export default function InventoryPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Inventory"
      subtitle="Track ingredients, suppliers, stock movements, and low-stock alerts."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/inventory"
    >
      <div className="glass-panel rounded-3xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">No inventory items yet</h2>
          <p className="mt-1 text-sm text-muted">
            Your stock management controls are built around reliable, auditable tracking.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {RULES.map((rule) => (
            <li
              key={rule}
              className="rounded-2xl border border-border/70 bg-white/75 px-4 py-3 text-sm text-foreground"
            >
              {rule}
            </li>
          ))}
        </ul>
      </div>
    </DashboardShell>
  );
}
