import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  OrganizationsTable,
  type AdminOrgRow,
} from "@/components/admin/organizations-table";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { getVerifiedPlatformAdmin } from "@/modules/admin/actions";

async function OrganizationsContent() {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) {
    return (
      <div className="surface-panel mx-auto max-w-lg rounded-2xl p-8 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="text-lg font-bold text-foreground">Platform Admin Access Required</h2>
        <div className="flex justify-center gap-2.5">
          <Link href="/login" className="btn-dark !py-2 !text-xs">Sign in</Link>
          <Link href="/admin/security" className="btn-primary !py-2 !text-xs">Verify 2FA</Link>
        </div>
      </div>
    );
  }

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
}

export default function AdminOrganizationsPage() {
  return (
    <DashboardShell
      sectionLabel="Super Admin"
      title="Organizations"
      subtitle="Search, filter, suspend, or reactivate customer workspaces."
      navItems={SUPER_ADMIN_NAV}
      activeHref="/admin/organizations"
      variant="admin"
      showTrialCard={false}
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading organizations...
          </div>
        }
      >
        <OrganizationsContent />
      </Suspense>
    </DashboardShell>
  );
}
