import { headers } from "next/headers";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BillingCalculator } from "@/components/dashboard/billing-calculator";
import { TableCombinedBills } from "@/components/dashboard/table-combined-bills";
import { TenantRazorpayCard } from "@/components/dashboard/tenant-razorpay-card";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getTenantRazorpayStatus } from "@/lib/payments/tenant-razorpay";
import { resolveLiveOriginFromHeaders } from "@/lib/url/request-origin";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";
import { parseCustomerOrderNotes } from "@/modules/orders/customer-notes";
import { groupUnpaidOrdersByTable } from "@/modules/orders/security";

async function OpenTableBillsSection() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return <TableCombinedBills initialGroups={[]} />;
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, payment_status, total_minor_units, tax_minor_units, customer_notes, created_at, dining_tables(label), order_items(item_name, quantity, line_total_minor_units)",
    )
    .eq("organization_id", ctx.organizationId)
    .neq("status", "cancelled")
    .neq("payment_status", "paid")
    .order("created_at", { ascending: true })
    .limit(200);

  const rawOrders = (data ?? []).map((row) => {
    const tableRel = row.dining_tables as { label?: string } | { label?: string }[] | null;
    const tableLabel = Array.isArray(tableRel) ? tableRel[0]?.label : tableRel?.label;
    const parsed = parseCustomerOrderNotes(row.customer_notes);
    const items = (row.order_items ?? []).map((it) => ({
      itemName: it.item_name,
      quantity: Number(it.quantity ?? 1),
      lineTotalMinorUnits: Number(it.line_total_minor_units ?? 0),
    }));
    return {
      id: row.id,
      orderNumber: row.order_number,
      status: row.status,
      paymentStatus: row.payment_status,
      totalMinorUnits: Number(row.total_minor_units ?? 0),
      taxMinorUnits: Number(row.tax_minor_units ?? 0),
      sourceLabel: tableLabel || parsed.sourceLabel,
      guestName: parsed.guestName,
      createdAt: row.created_at,
      items,
    };
  });

  return <TableCombinedBills initialGroups={groupUnpaidOrdersByTable(rawOrders)} />;
}

async function ClientPaymentSection() {
  const [ctx, flags, headerStore] = await Promise.all([
    getAuthenticatedContext(),
    getPlatformFeatureFlags(),
    headers(),
  ]);

  if (!ctx?.organizationId) {
    return (
      <TenantRazorpayCard
        globalFlagOn={flags.online_payments}
        orgToggleOn={false}
        connected={false}
        keyIdPreview={null}
        hasWebhookSecret={false}
        migrationReady={true}
        webhookUrl={null}
        canManage={false}
      />
    );
  }

  const status = await getTenantRazorpayStatus(ctx.organizationId);
  const baseUrl = resolveLiveOriginFromHeaders(headerStore);
  const webhookUrl = `${baseUrl}/api/payments/webhook/${ctx.organizationId}`;
  const canManage = ctx.roleKey === "owner" || ctx.roleKey === "admin";

  return (
    <TenantRazorpayCard
      globalFlagOn={status.globalFlagOn}
      orgToggleOn={status.orgToggleOn}
      connected={status.connected}
      keyIdPreview={status.keyIdPreview}
      hasWebhookSecret={status.hasWebhookSecret}
      migrationReady={status.migrationReady}
      webhookUrl={webhookUrl}
      canManage={canManage}
    />
  );
}

export default function BillingPage() {
  return (
    <DashboardShell
      sectionLabel="Management"
      title="Billing & GST"
      subtitle="Settle combined table bills, calculate GST checks, and connect your own Razorpay when needed."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/billing"
    >
      <div className="space-y-6">
        <Suspense
          fallback={
            <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
              Loading open table bills...
            </div>
          }
        >
          <OpenTableBillsSection />
        </Suspense>

        <BillingCalculator />

        <Suspense
          fallback={
            <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
              Loading payment settings...
            </div>
          }
        >
          <ClientPaymentSection />
        </Suspense>
      </div>
    </DashboardShell>
  );
}
