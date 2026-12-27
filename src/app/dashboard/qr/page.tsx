import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { QrStudio, type TableSuggestion } from "@/components/dashboard/qr-studio";
import { SavedQrTable, type SavedQrRow } from "@/components/dashboard/saved-qr-table";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { QR_RESOURCE_TYPES, type QrResourceType } from "@/modules/qr/service";

function isValidResourceType(value?: string): value is QrResourceType {
  return Boolean(value && (QR_RESOURCE_TYPES as readonly string[]).includes(value));
}

async function QrWorkspaceContent({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ label?: string; type?: string }>;
}>) {
  const params = await searchParams;
  const ctx = await getAuthenticatedContext();
  const initialLabel = params.label?.trim() || undefined;
  const initialType = isValidResourceType(params.type) ? params.type : undefined;

  if (!ctx?.organizationId) {
    return (
      <div className="space-y-6">
        <QrStudio initialLabel={initialLabel} initialType={initialType} />
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const [qrRes, tablesRes] = await Promise.all([
    supabase
      .from("qr_codes")
      .select("id, label, resource_type, status, created_at")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("dining_tables")
      .select("id, table_number, label")
      .eq("organization_id", ctx.organizationId)
      .order("table_number", { ascending: true })
      .limit(50),
  ]);

  const rows: SavedQrRow[] = (qrRes.data ?? []).map((qr) => ({
    id: qr.id,
    label: qr.label,
    resourceType: qr.resource_type,
    status: qr.status,
    createdAt: qr.created_at,
  }));

  const tableSuggestions: TableSuggestion[] = (tablesRes.data ?? []).map((t) => ({
    id: t.id,
    tableNumber: t.table_number,
    label: t.label,
  }));

  return (
    <div className="space-y-6">
      <QrStudio
        initialLabel={initialLabel}
        initialType={initialType}
        tableSuggestions={tableSuggestions}
        businessName={ctx.organizationName}
      />
      {rows.length > 0 ? (
        <SavedQrTable rows={rows} businessName={ctx.organizationName} />
      ) : (
        <div className="surface-panel rounded-2xl p-8 text-center text-sm text-muted">
          No saved QR codes yet. Generate your first QR card above to save and print it.
        </div>
      )}
    </div>
  );
}

export default function QrPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ label?: string; type?: string }>;
}>) {
  return (
    <DashboardShell
      sectionLabel="Catalog"
      title="QR Codes"
      subtitle="Save print-ready poster PNGs, print single cards or A4 sheets, rename, revoke, or delete anytime."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/qr"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading QR studio...
          </div>
        }
      >
        <QrWorkspaceContent searchParams={searchParams} />
      </Suspense>
    </DashboardShell>
  );
}
