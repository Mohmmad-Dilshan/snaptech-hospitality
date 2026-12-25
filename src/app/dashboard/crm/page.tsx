import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function CrmPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Customer CRM & Feedback"
      subtitle="Consent-first customer profiles, visit frequency, and order feedback."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/crm"
    >
      <div className="glass-panel rounded-2xl p-8 text-center">
        <h2 className="text-base font-semibold text-foreground">No customer records loaded</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          Customer data is collected only with explicit notice and recorded in{" "}
          <code>customer_consents</code> per channel (WhatsApp, Email, SMS, Loyalty). No sample
          customers are fabricated.
        </p>
      </div>
    </DashboardShell>
  );
}
