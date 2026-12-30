import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BusinessGuideView } from "@/components/dashboard/business-guide-view";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function BusinessGuidePage() {
  return (
    <DashboardShell
      sectionLabel="Help"
      title="Feature Guide"
      subtitle="Learn what every tool does, why it matters, and how to use it in minutes."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/guide"
    >
      <BusinessGuideView />
    </DashboardShell>
  );
}
