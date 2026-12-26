import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function CrmPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Customers & Feedback"
      subtitle="Customer profiles, visit history, loyalty consent, and guest feedback."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/crm"
    >
      <div className="glass-panel rounded-3xl p-8 text-center">
        <h2 className="text-base font-semibold text-foreground">No customer records yet</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          Guest profiles and communication preferences are collected only with explicit customer
          consent across WhatsApp, email, and loyalty programs.
        </p>
      </div>
    </DashboardShell>
  );
}
