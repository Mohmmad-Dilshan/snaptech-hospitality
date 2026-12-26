import { Suspense } from "react";
import { Shield } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

const KDS_LANES = [
  { status: "pending", label: "New Order" },
  { status: "confirmed", label: "Accepted" },
  { status: "preparing", label: "Preparing" },
  { status: "ready", label: "Ready" },
] as const;

async function KitchenLiveContent() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-sm text-muted">
        Sign in to view live kitchen tickets.
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  // Intentionally selects NO financial/billing columns (least-privilege privacy)
  const { data: orders } = await supabase
    .from("orders")
    .select("id, order_number, status, customer_notes, order_items(item_name, quantity)")
    .eq("organization_id", ctx.organizationId)
    .in("status", ["pending", "confirmed", "preparing", "ready"])
    .order("created_at", { ascending: true });

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {KDS_LANES.map((lane) => {
        const laneOrders = (orders ?? []).filter((o) => o.status === lane.status);
        return (
          <section key={lane.status} className="glass-panel flex min-h-64 flex-col rounded-2xl p-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-sm font-semibold text-foreground">{lane.label}</h2>
              <span className="rounded-md bg-white/80 px-2 py-0.5 text-xs font-semibold text-muted">
                {laneOrders.length}
              </span>
            </div>

            {laneOrders.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-2 py-8 text-center text-xs text-muted">
                No tickets
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {laneOrders.map((order) => {
                  const items = (order.order_items ?? []) as Array<{
                    item_name: string;
                    quantity: number;
                  }>;
                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-border/70 bg-white/85 p-3 text-xs"
                    >
                      <div className="font-semibold text-foreground">{order.order_number}</div>
                      {order.customer_notes && (
                        <p className="mt-1 text-muted">{order.customer_notes}</p>
                      )}
                      <ul className="mt-2 space-y-1 border-t border-border/50 pt-2 text-foreground">
                        {items.map((it, idx) => (
                          <li key={idx}>
                            <strong>{it.quantity}×</strong> {it.item_name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

export default function KitchenPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Kitchen Display"
      subtitle="Live preparation tickets with zero financial exposure."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/kitchen"
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-foreground">
          <Shield className="h-4 w-4 shrink-0 text-primary" />
          <span>
            Kitchen staff see only items, quantities, and notes — never revenue, GST totals, or
            billing settings.
          </span>
        </div>

        <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading kitchen queue...</div>}>
          <KitchenLiveContent />
        </Suspense>
      </div>
    </DashboardShell>
  );
}
