import { Suspense } from "react";
import Link from "next/link";
import { Shield } from "lucide-react";
import type { OrderStatus } from "@/config/app";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { KdsBoard, type KdsTicket } from "@/components/dashboard/kds-board";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

async function KitchenLiveContent() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Sign in to view kitchen tickets</h2>
        <p className="text-sm text-muted">
          Connect your workspace to start receiving live prep tickets on this display.
        </p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  // Intentionally selects NO financial/billing columns (least-privilege privacy)
  const { data: orders } = await supabase
    .from("orders")
    .select("id, order_number, status, customer_notes, created_at, order_items(item_name, quantity)")
    .eq("organization_id", ctx.organizationId)
    .in("status", ["pending", "confirmed", "preparing", "ready"])
    .order("created_at", { ascending: true });

  const tickets: KdsTicket[] = (orders ?? []).map((order) => {
    const rawItems = (order.order_items ?? []) as Array<{
      item_name: string;
      quantity: number;
    }>;
    return {
      id: order.id,
      orderNumber: order.order_number,
      status: order.status as OrderStatus,
      customerNotes: order.customer_notes,
      createdAt: order.created_at,
      items: rawItems.map((it) => ({
        itemName: it.item_name,
        quantity: it.quantity,
      })),
    };
  });

  return <KdsBoard tickets={tickets} />;
}

export default function KitchenPage() {
  return (
    <DashboardShell
      sectionLabel="Operations"
      title="Kitchen Display"
      subtitle="Tablet-ready prep lanes with zero financial data exposure."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/kitchen"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-2.5 rounded-xl border border-primary/20 bg-primary-soft px-4 py-3 text-xs font-medium text-foreground">
          <Shield className="h-4 w-4 shrink-0 text-primary" />
          <span>
            Least-privilege view: kitchen staff see only items, quantities, and notes — never
            revenue, GST totals, or billing settings.
          </span>
        </div>

        <Suspense
          fallback={
            <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
              Loading kitchen queue...
            </div>
          }
        >
          <KitchenLiveContent />
        </Suspense>
      </div>
    </DashboardShell>
  );
}
