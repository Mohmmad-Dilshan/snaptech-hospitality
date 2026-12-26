import { HeartHandshake } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function CrmPage() {
  return (
    <DashboardShell
      sectionLabel="Management"
      title="Customers & Feedback"
      subtitle="Customer profiles, visit history, loyalty consent, and guest feedback."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/crm"
    >
      <div className="surface-panel rounded-2xl p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <HeartHandshake className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-bold text-foreground">No customer records yet</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          Guest profiles and communication preferences are collected only with explicit customer
          consent across WhatsApp, email, and loyalty programs.
        </p>
      </div>
    </DashboardShell>
  );
}
