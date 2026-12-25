import { ORDER_STATUSES } from "@/config/app";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function OrdersPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Order Management"
      subtitle="Idempotent orders with immutable status history and separate payment tracking."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/orders"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {["all", ...ORDER_STATUSES].map((status) => (
            <span
              key={status}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize ${
                status === "all"
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border bg-white/70 text-muted"
              }`}
            >
              {status}
            </span>
          ))}
        </div>

        <div className="glass-panel rounded-2xl p-8 text-center">
          <h2 className="text-base font-semibold text-foreground">No orders placed yet</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
            Zero fake orders are seeded. Once PostgreSQL is connected via migration{" "}
            <code>0003_phase3_orders_kds_billing.sql</code>, live QR, counter, and staff orders
            will stream here with full status auditing.
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
