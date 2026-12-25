import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

const MENU_RULES = [
  "Integer paise pricing — zero floating-point rounding drift.",
  "Veg / non-veg / egg / vegan indicators & allergen metadata.",
  "Optional and required modifier groups (variants & add-ons).",
  "Server-side availability checks block ordering out-of-stock items.",
];

export default function MenuPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Digital Menu Builder"
      subtitle="Categories, items, variants, add-ons, and tax-ready pricing."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/menu"
    >
      <div className="space-y-6">
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-semibold text-foreground">No outlet menu created yet</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Once Supabase is connected locally or in production, menus, categories, items, variants,
            and modifier groups persist to PostgreSQL with tenant-isolated RLS policies (migration{" "}
            <code>0002_phase2_qr_menu_tables.sql</code>).
          </p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {MENU_RULES.map((rule) => (
              <li
                key={rule}
                className="rounded-xl border border-border/70 bg-white/60 px-4 py-3 text-sm text-foreground"
              >
                {rule}
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Link
              href="/dashboard/qr"
              className="inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Open QR Engine →
            </Link>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
