import Link from "next/link";
import {
  DashboardShell,
  type SidebarNavItem,
} from "@/components/dashboard/dashboard-shell";

const NAV_ITEMS: readonly SidebarNavItem[] = [
  { label: "Overview", href: "/dashboard" },
  { label: "Outlets", href: "/dashboard", badge: "P1" },
  { label: "Digital Menu", href: "/dashboard", badge: "P2" },
  { label: "QR Codes", href: "/dashboard", badge: "P2" },
  { label: "Tables", href: "/dashboard", badge: "P2" },
  { label: "Orders", href: "/dashboard", badge: "P3" },
  { label: "Kitchen (KDS)", href: "/dashboard", badge: "P3" },
  { label: "Billing & Payments", href: "/dashboard", badge: "P3" },
  { label: "Staff & RBAC", href: "/dashboard", badge: "P4" },
  { label: "Inventory", href: "/dashboard", badge: "P4" },
  { label: "CRM", href: "/dashboard", badge: "P4" },
  { label: "Analytics", href: "/dashboard", badge: "P4" },
  { label: "Subscription", href: "/dashboard", badge: "P4" },
];

export default function DashboardPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Business Dashboard"
      subtitle="Tenant-isolated operations portal — live data appears after Supabase sign-in."
      navItems={NAV_ITEMS}
      activeHref="/dashboard"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["Today's Revenue", "Total Orders", "Pending Orders", "QR Scans"].map((label) => (
            <div key={label} className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs font-medium text-muted">{label}</p>
              <p className="mt-2 text-2xl font-semibold text-foreground">—</p>
              <p className="mt-1 text-xs text-muted">Connect database for live data</p>
            </div>
          ))}
        </div>

        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">No active organization loaded</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            In line with PRD development rules, this dashboard displays zero fabricated revenue,
            orders, or customer analytics. Once Supabase is configured locally or in the cloud,
            authenticated members will only see their own organization&apos;s outlets and data.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/onboarding"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
            >
              Try onboarding flow
            </Link>
            <Link
              href="/api/health"
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-surface"
            >
              Check API health
            </Link>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
