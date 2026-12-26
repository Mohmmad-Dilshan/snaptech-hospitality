import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

const RULES = [
  "Every stock adjustment is recorded with a complete audit trail.",
  "Quantities stay protected from accidental negative deductions.",
  "Low-stock alerts trigger automatically when supplies hit reorder thresholds.",
  "Corrections use clear reversal entries so inventory counts remain accurate.",
];

export default function InventoryPage() {
  return (
    <DashboardShell
      sectionLabel="Management"
      title="Inventory"
      subtitle="Track ingredients, suppliers, stock movements, and low-stock alerts."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/inventory"
    >
      <div className="surface-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-foreground">No inventory items yet</h2>
            <p className="mt-1 text-sm text-muted">
              Ledger rules and database tables are ready for auditable ingredient tracking.
            </p>
          </div>
          <Link href="/dashboard/menu" className="btn-secondary !py-2 !text-xs">
            Manage menu items
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {RULES.map((rule) => (
            <li
              key={rule}
              className="flex items-start gap-2.5 rounded-xl border border-border bg-background/60 px-4 py-3 text-sm text-foreground"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Check className="h-3 w-3" />
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>
    </DashboardShell>
  );
}
