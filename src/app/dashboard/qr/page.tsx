import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { QrStudio } from "@/components/dashboard/qr-studio";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function QrPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="QR Management Engine"
      subtitle="Generate opaque, non-guessable QR codes with PNG & SVG exports."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/qr"
    >
      <QrStudio />
    </DashboardShell>
  );
}
