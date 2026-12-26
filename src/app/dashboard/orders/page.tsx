import { Suspense } from "react";
import Link from "next/link";
import type { OrderStatus } from "@/config/app";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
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
      <div className="glass-panel rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-foreground">Workspace required</h2>
        <p className="text-sm text-muted">Sign in to view and manage incoming orders.</p>
        <Link href="/login" className="inline-flex rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("orders")
    .select(
      "id, order_number, order_source, status, payment_status, total_minor_units, customer_notes, created_at",
    )
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false })
    .limit(50);

  const orders: LiveOrderRow[] = (data ?? []).map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    orderSource: row.order_source,
    status: row.status as OrderStatus,
    paymentStatus: row.payment_status,
    totalMinorUnits: Number(row.total_minor_units),
    customerNotes: row.customer_notes,
    createdAt: row.created_at,
  }));

  return <LiveOrdersBoard orders={orders} />;
}

export default function OrdersPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Orders"
      subtitle="Live customer QR and counter orders with full status tracking."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/orders"
    >
      <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading orders...</div>}>
        <OrdersLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
