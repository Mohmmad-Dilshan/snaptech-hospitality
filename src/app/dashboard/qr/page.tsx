import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { QrStudio } from "@/components/dashboard/qr-studio";
import { SavedQrTable, type SavedQrRow } from "@/components/dashboard/saved-qr-table";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

async function SavedQrList() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("qr_codes")
    .select("id, label, resource_type, status")
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!data || data.length === 0) {
    return (
      <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
        No saved QR codes yet. Generate one above to store it in your workspace.
      </div>
    );
  }

  const rows: SavedQrRow[] = data.map((qr) => ({
    id: qr.id,
    label: qr.label,
    resourceType: qr.resource_type,
    status: qr.status,
  }));

  return <SavedQrTable rows={rows} />;
}

export default function QrPage() {
  return (
    <DashboardShell
      sectionLabel="Catalog"
      title="QR Codes"
      subtitle="Generate, print, revoke, or reactivate secure QR codes."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/qr"
    >
      <div className="space-y-6">
        <QrStudio />
        <Suspense fallback={null}>
          <SavedQrList />
        </Suspense>
      </div>
    </DashboardShell>
  );
}
