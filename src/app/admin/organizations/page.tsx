import { Suspense } from "react";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  OrganizationsTable,
  type AdminOrgRow,
} from "@/components/admin/organizations-table";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";

function countByOrg(rows: Array<{ organization_id: string }> | null): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows ?? []) {
    counts.set(row.organization_id, (counts.get(row.organization_id) ?? 0) + 1);
  }
  return counts;
}

function OrganizationsContent() {
  return (
    <AdminShellGate
      title="Organizations"
      subtitle="Search, filter, monitor usage, suspend, or reactivate customer workspaces."
      activeHref="/admin/organizations"
    >
      {async () => {
        const admin = createSupabaseAdminClient();
        const [orgsRes, menuRes, qrRes, orderRes] = await Promise.all([
          admin
            .from("organizations")
            .select("id, name, slug, business_type, status, created_at")
            .order("created_at", { ascending: false })
            .limit(100),
          admin.from("menu_items").select("organization_id"),
          admin.from("qr_codes").select("organization_id"),
          admin.from("orders").select("organization_id"),
        ]);

        const menuCounts = countByOrg(menuRes.data);
        const qrCounts = countByOrg(qrRes.data);
        const orderCounts = countByOrg(orderRes.data);

        const rows: AdminOrgRow[] = (orgsRes.data ?? []).map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          businessType: row.business_type,
          status: row.status,
          createdAt: row.created_at,
          menuCount: menuCounts.get(row.id) ?? 0,
          qrCount: qrCounts.get(row.id) ?? 0,
          orderCount: orderCounts.get(row.id) ?? 0,
        }));

        return <OrganizationsTable rows={rows} />;
      }}
    </AdminShellGate>
  );
}

export default function AdminOrganizationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-admin-bg text-xs text-white/70">
          Verifying admin session...
        </div>
      }
    >
      <OrganizationsContent />
    </Suspense>
  );
}
