import { Suspense } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { formatINR } from "@/lib/money";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { computeSalesSummary } from "@/modules/analytics/definitions";

async function AnalyticsLiveContent() {
  const ctx = await getAuthenticatedContext();

  if (!ctx?.organizationId) {
    return (
      <div className="glass-panel rounded-3xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-foreground">Sign in to view reports</h2>
        <p className="text-sm text-muted">
          Live sales and order summaries are scoped strictly to your organization.
        </p>
        <Link href="/login" className="inline-flex rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("subtotal_minor_units, discount_minor_units, tax_minor_units, status, payment_status")
    .eq("organization_id", ctx.organizationId)
    .neq("status", "cancelled");

  let gross = 0;
  let discounts = 0;
  let taxes = 0;
  let paidCount = 0;

  for (const row of orders ?? []) {
    gross += Number(row.subtotal_minor_units ?? 0);
    discounts += Number(row.discount_minor_units ?? 0);
    taxes += Number(row.tax_minor_units ?? 0);
    if (row.payment_status === "paid") {
      paidCount += 1;
    }
  }

  const summary = computeSalesSummary({
    grossOrderValueMinorUnits: gross,
    discountsMinorUnits: discounts,
    taxesMinorUnits: taxes,
    refundsMinorUnits: 0,
  });

  const totalOrders = (orders ?? []).length;
  const avgOrder = totalOrders > 0 ? Math.round(summary.netSalesMinorUnits / totalOrders) : 0;

  const cards = [
    { name: "Net Sales", value: formatINR(summary.netSalesMinorUnits), detail: "Gross value minus discounts and refunds." },
    { name: "Gross Order Value", value: formatINR(summary.grossOrderValueMinorUnits), detail: "Order subtotals before discounts and taxes." },
    { name: "Collected GST", value: formatINR(summary.taxesMinorUnits), detail: "Tracked separately from net sales." },
    { name: "Total Orders", value: String(totalOrders), detail: "Excludes cancelled orders." },
    { name: "Paid Orders", value: String(paidCount), detail: "Orders marked verified paid." },
    { name: "Average Order Value", value: formatINR(avgOrder), detail: "Net sales divided by active orders." },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((kpi) => (
        <div key={kpi.name} className="glass-card rounded-3xl p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{kpi.name}</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{kpi.value}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted">{kpi.detail}</p>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Reports & Analytics"
      subtitle="Live integer-paise financial summaries from your real orders."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/analytics"
    >
      <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading analytics...</div>}>
        <AnalyticsLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
