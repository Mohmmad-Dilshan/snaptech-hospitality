import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

const RULES = [
  "Every adjustment writes an immutable row in inventory_movements.",
  "Stock quantities cannot go negative via order consumption or wastage.",
  "Low-stock alerts trigger when quantity_on_hand <= reorder_threshold.",
  "Corrections use explicit reversal entries — never silent overwrites.",
];

export default function InventoryPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Inventory Management"
      subtitle="Transactional stock ledger, suppliers, and low-stock monitoring."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/inventory"
    >
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">No inventory items added yet</h2>
          <p className="mt-1 text-sm text-muted">
            Backed by migration <code>0004_phase4_business_management.sql</code> with strict
            non-negative quantity constraints.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {RULES.map((rule) => (
            <li
              key={rule}
              className="rounded-xl border border-border/70 bg-white/60 px-4 py-3 text-sm text-foreground"
            >
              {rule}
            </li>
          ))}
        </ul>
      </div>
    </DashboardShell>
  );
}
