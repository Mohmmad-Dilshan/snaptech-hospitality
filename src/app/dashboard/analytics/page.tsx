import { Suspense } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  BarChart3,
  ClipboardList,
  IndianRupee,
  Percent,
  ReceiptText,
} from "lucide-react";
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
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Sign in to view reports</h2>
        <p className="text-sm text-muted">
          Live sales and order summaries are scoped strictly to your organization.
        </p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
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
    if (row.payment_status === "paid") paidCount += 1;
  }

  const summary = computeSalesSummary({
    grossOrderValueMinorUnits: gross,
    discountsMinorUnits: discounts,
    taxesMinorUnits: taxes,
    refundsMinorUnits: 0,
  });

  const totalOrders = (orders ?? []).length;
  const avgOrder = totalOrders > 0 ? Math.round(summary.netSalesMinorUnits / totalOrders) : 0;
  const paidRate = totalOrders > 0 ? Math.round((paidCount / totalOrders) * 100) : 0;

  const cards = [
    { name: "Net Sales", value: formatINR(summary.netSalesMinorUnits), detail: "Gross value minus discounts & refunds", icon: IndianRupee, tone: "bg-primary-soft text-primary" },
    { name: "Gross Order Value", value: formatINR(summary.grossOrderValueMinorUnits), detail: "Order subtotals before discounts & GST", icon: BarChart3, tone: "bg-slate-100 text-slate-700" },
    { name: "Collected GST", value: formatINR(summary.taxesMinorUnits), detail: "Tracked separately from net sales", icon: ReceiptText, tone: "bg-amber-50 text-amber-800" },
    { name: "Active Orders", value: String(totalOrders), detail: "Excludes cancelled orders", icon: ClipboardList, tone: "bg-blue-50 text-blue-700" },
    { name: "Paid Orders", value: `${paidCount} (${paidRate}%)`, detail: "Marked paid via Cash/UPI/Card", icon: BadgeCheck, tone: "bg-emerald-50 text-emerald-700" },
    { name: "Average Order Value", value: formatINR(avgOrder), detail: "Net sales divided by active orders", icon: Percent, tone: "bg-teal-50 text-teal-700" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.name} className="surface-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {kpi.name}
                </p>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold tracking-tight text-foreground tabular-nums">
                {kpi.value}
              </p>
              <p className="mt-1.5 text-xs text-muted">{kpi.detail}</p>
            </div>
          );
        })}
      </div>

      <section className="surface-panel rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-foreground">Revenue Composition</h2>
          <p className="text-xs text-muted">
            Computed from real non-cancelled orders in integer paise.
          </p>
        </div>
        {totalOrders === 0 ? (
          <p className="text-sm text-muted">
            No completed orders yet. Revenue breakdown will populate automatically once orders arrive.
          </p>
        ) : (
          <div className="space-y-3">
            {[
              { label: "Net Sales", amount: summary.netSalesMinorUnits, color: "bg-primary" },
              { label: "GST Collected", amount: summary.taxesMinorUnits, color: "bg-amber-500" },
              { label: "Discounts Given", amount: summary.discountsMinorUnits, color: "bg-slate-400" },
            ].map((bar) => {
              const denom = Math.max(1, summary.grossOrderValueMinorUnits + summary.taxesMinorUnits);
              const pct = Math.min(100, Math.round((bar.amount / denom) * 100));
              return (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold tabular-nums">
                    <span className="text-foreground">{bar.label}</span>
                    <span className="text-muted">
                      {formatINR(bar.amount)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className={`h-full rounded-full ${bar.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <DashboardShell
      sectionLabel="Management"
      title="Reports & Analytics"
      subtitle="Live integer-paise financial summaries from your real orders."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/analytics"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading analytics...
          </div>
        }
      >
        <AnalyticsLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
