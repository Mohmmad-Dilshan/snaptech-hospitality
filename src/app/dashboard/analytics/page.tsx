import { Suspense } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AnalyticsReportView } from "@/components/dashboard/analytics-report-view";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import type { AnalyticsOrderRecord } from "@/modules/analytics/report-helpers";

async function AnalyticsLiveContent() {
  const ctx = await getAuthenticatedContext();

  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Sign in to view reports</h2>
        <p className="text-sm text-muted">
          Live sales, top dishes, and order summaries appear here once you sign in.
        </p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("orders")
    .select(
      "id, status, payment_status, subtotal_minor_units, discount_minor_units, tax_minor_units, total_minor_units, created_at, order_items(item_name, quantity, line_total_minor_units)",
    )
    .eq("organization_id", ctx.organizationId)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(500);

  const orders: AnalyticsOrderRecord[] = (data ?? []).map((row) => {
    const rawItems = (row.order_items ?? []) as Array<{
      item_name: string;
      quantity: number;
      line_total_minor_units: number | string;
    }>;
    return {
      id: row.id,
      status: row.status,
      paymentStatus: row.payment_status,
      subtotalMinorUnits: Number(row.subtotal_minor_units ?? 0),
      discountMinorUnits: Number(row.discount_minor_units ?? 0),
      taxMinorUnits: Number(row.tax_minor_units ?? 0),
      totalMinorUnits: Number(row.total_minor_units ?? 0),
      createdAt: row.created_at,
      items: rawItems.map((it) => ({
        itemName: it.item_name,
        quantity: Number(it.quantity ?? 0),
        lineTotalMinorUnits: Number(it.line_total_minor_units ?? 0),
      })),
    };
  });

  return <AnalyticsReportView orders={orders} />;
}

export default function AnalyticsPage() {
  return (
    <DashboardShell
      sectionLabel="Business"
      title="Reports"
      subtitle="Sales trends, top selling dishes, GST totals, and CSV export."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/analytics"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading reports...
          </div>
        }
      >
        <AnalyticsLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
