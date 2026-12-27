import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  AdminUsersView,
  type AdminUserRow,
} from "@/components/admin/admin-users-view";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { getAdminAuthContext } from "@/modules/admin/auth";

async function AdminUsersBody() {
  const auth = await getAdminAuthContext();
  const currentAdminId =
    auth.status === "verified" || auth.status === "mfa_required" ? auth.admin.id : "";

  const admin = createSupabaseAdminClient();
  const [profilesRes, membersRes] = await Promise.all([
    admin
      .from("user_profiles")
      .select("id, email, full_name, is_platform_admin, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    admin.from("organization_members").select("user_id, organizations(name)"),
  ]);

  const orgsByUser = new Map<string, string[]>();
  for (const m of membersRes.data ?? []) {
    const orgRel = m.organizations as
      | { name?: string }
      | { name?: string }[]
      | null
      | undefined;
    const orgName = Array.isArray(orgRel) ? orgRel[0]?.name : orgRel?.name;
    if (!orgName) continue;
    const list = orgsByUser.get(m.user_id) ?? [];
    if (!list.includes(orgName)) list.push(orgName);
    orgsByUser.set(m.user_id, list);
  }

  const rows: AdminUserRow[] = (profilesRes.data ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    fullName: u.full_name ?? null,
    isPlatformAdmin: Boolean(u.is_platform_admin),
    organizations: orgsByUser.get(u.id) ?? [],
    createdAt: u.created_at,
    isYou: u.id === currentAdminId,
  }));

  return <AdminUsersView initialRows={rows} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<AdminLoadingState />}>
      <AdminShellGate>
        <AdminUsersBody />
      </AdminShellGate>
    </Suspense>
  );
}
