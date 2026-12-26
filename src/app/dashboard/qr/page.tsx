import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { QrStudio } from "@/components/dashboard/qr-studio";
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
    .select("id, label, resource_type, status, created_at")
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!data || data.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-sm text-muted">
        No saved QR codes yet. Generate one above to store it in Supabase.
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-6">
      <h2 className="text-base font-semibold text-foreground">
        Saved QR Codes ({data.length})
      </h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border/70 text-xs uppercase text-muted">
            <tr>
              <th className="py-2.5 pr-4">Label</th>
              <th className="py-2.5 pr-4">Type</th>
              <th className="py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {data.map((qr) => (
              <tr key={qr.id}>
                <td className="py-3 pr-4 font-medium text-foreground">{qr.label}</td>
                <td className="py-3 pr-4 capitalize text-muted">{qr.resource_type}</td>
                <td className="py-3">
                  <span className="rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
                    {qr.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function QrPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="QR Management Engine"
      subtitle="Generate and save opaque QR codes with PNG & SVG exports."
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
