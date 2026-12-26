import { Suspense } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  InventoryManager,
  type InventoryItemRow,
} from "@/components/dashboard/inventory-manager";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

async function InventoryLiveContent() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Sign in to manage inventory</h2>
        <p className="text-sm text-muted">
          Track kitchen supplies, stock counts, and low-stock alerts for your venue.
        </p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("inventory_items")
    .select("id, name, unit, quantity_on_hand, reorder_threshold")
    .eq("organization_id", ctx.organizationId)
    .order("name", { ascending: true })
    .limit(200);

  const items: InventoryItemRow[] = (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    unit: row.unit,
    quantityOnHand: Number(row.quantity_on_hand ?? 0),
    reorderThreshold: Number(row.reorder_threshold ?? 0),
  }));

  return <InventoryManager items={items} />;
}

export default function InventoryPage() {
  return (
    <DashboardShell
      sectionLabel="Business"
      title="Inventory"
      subtitle="Add ingredients, update stock in one tap, and catch low-stock alerts early."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/inventory"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading inventory...
          </div>
        }
      >
        <InventoryLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
