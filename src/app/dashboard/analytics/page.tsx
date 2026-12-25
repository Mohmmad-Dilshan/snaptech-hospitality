import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

const KPI_DEFINITIONS = [
  { name: "Gross Order Value", detail: "Sum of order subtotals before discounts, taxes, and refunds." },
  { name: "Discounts", detail: "Total promotional or manual discounts deducted from gross value." },
  { name: "Taxes (GST)", detail: "Collected taxes tracked separately and excluded from net sales." },
  { name: "Refunds", detail: "Verified refunded amounts subtracted to compute net sales." },
  { name: "Net Sales", detail: "Gross Order Value − Discounts − Refunds." },
  { name: "QR Conversion", detail: "Confirmed customer orders divided by unique QR scan sessions." },
];

export default function AnalyticsPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Analytics & Reporting"
      subtitle="Consistent financial definitions in integer paise — zero fabricated charts."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/analytics"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {KPI_DEFINITIONS.map((kpi) => (
            <div key={kpi.name} className="glass-card rounded-2xl p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                {kpi.name}
              </p>
              <p className="mt-2 text-2xl font-semibold text-foreground">—</p>
              <p className="mt-2 text-xs leading-relaxed text-muted">{kpi.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
