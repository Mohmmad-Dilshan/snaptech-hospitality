import { Suspense } from "react";
import Link from "next/link";
import type { OrderStatus } from "@/config/app";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  ServiceAlertsStrip,
  type ServiceAlertRow,
} from "@/components/dashboard/service-alerts-strip";
import {
  LiveOrdersBoard,
  type LiveOrderRow,
} from "@/components/dashboard/live-orders-board";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

async function OrdersLiveContent() {
  const ctx = await getAuthenticatedContext();

  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Workspace required</h2>
        <p className="text-sm text-muted">Sign in to view and manage incoming orders.</p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const [ordersRes, alertsRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, order_number, order_source, status, payment_status, total_minor_units, customer_notes, created_at, dining_tables(label, table_number), order_items(item_name, quantity, unit_price_minor_units)",
      )
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("table_service_requests")
      .select("id, source_label, request_type, note, created_at")
      .eq("organization_id", ctx.organizationId)
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const orders: LiveOrderRow[] = (ordersRes.data ?? []).map((row) => {
    const rawItems = (row.order_items ?? []) as Array<{
      item_name: string;
      quantity: number;
      unit_price_minor_units?: number | string | null;
    }>;
    const tblRel = row.dining_tables as
      | { label?: string | null; table_number?: string | null }
      | { label?: string | null; table_number?: string | null }[]
      | null
      | undefined;
    const tbl = Array.isArray(tblRel) ? tblRel[0] : tblRel;
    return {
      id: row.id,
      orderNumber: row.order_number,
      orderSource: row.order_source,
      tableLabel: tbl?.label || tbl?.table_number || null,
      status: row.status as OrderStatus,
      paymentStatus: row.payment_status,
      totalMinorUnits: Number(row.total_minor_units),
      customerNotes: row.customer_notes,
      createdAt: row.created_at,
      items: rawItems.map((it) => ({
        itemName: it.item_name,
        quantity: Number(it.quantity),
        unitPriceMinorUnits: Number(it.unit_price_minor_units ?? 0),
      })),
    };
  });

  // Safe fallback before migration 0011 is applied
  const alerts: ServiceAlertRow[] = alertsRes.error
    ? []
    : (alertsRes.data ?? []).map((row) => ({
        id: row.id,
        sourceLabel: row.source_label,
        requestType: row.request_type as ServiceAlertRow["requestType"],
        note: row.note,
        createdAt: row.created_at,
      }));

  return (
    <div className="space-y-4">
      <ServiceAlertsStrip alerts={alerts} />
      <LiveOrdersBoard orders={orders} alertIds={alerts.map((a) => a.id)} />
    </div>
  );
}

export default function OrdersPage() {
  return (
    <DashboardShell
      sectionLabel="Operations"
      title="Live Orders"
      subtitle="See ordered dishes, update status, and record Cash / UPI / Card payments."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/orders"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading orders...
          </div>
        }
      >
        <OrdersLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
