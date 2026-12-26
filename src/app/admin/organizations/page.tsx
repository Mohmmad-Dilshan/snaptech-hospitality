import { Suspense } from "react";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  OrganizationsTable,
  type AdminOrgRow,
} from "@/components/admin/organizations-table";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";

async function OrganizationsContent() {
  return (
    <AdminShellGate
      title="Organizations"
      subtitle="Search, filter, suspend, or reactivate customer workspaces."
      activeHref="/admin/organizations"
    >
      {async () => {
        const admin = createSupabaseAdminClient();
        const { data } = await admin
          .from("organizations")
          .select("id, name, slug, business_type, status, created_at")
          .order("created_at", { ascending: false })
          .limit(100);

        const rows: AdminOrgRow[] = (data ?? []).map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          businessType: row.business_type,
          status: row.status,
          createdAt: row.created_at,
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
