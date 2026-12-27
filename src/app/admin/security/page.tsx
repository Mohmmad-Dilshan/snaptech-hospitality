import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminMfaPanel } from "@/components/admin/admin-mfa-panel";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  AdminTeamManager,
  type PlatformAdminMember,
} from "@/components/admin/admin-team-manager";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { getAdminAuthContext } from "@/modules/admin/auth";

async function AdminSecurityBody() {
  const auth = await getAdminAuthContext();
  if (auth.status !== "verified" && auth.status !== "mfa_required") {
    return null;
  }

  const adminUser = auth.admin;
  const showTeamManager = !adminUser.mfaEnrolled || adminUser.aal === "aal2";
  let admins: PlatformAdminMember[] = [];

  if (showTeamManager) {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("user_profiles")
      .select("id, email, full_name")
      .eq("is_platform_admin", true)
      .order("created_at", { ascending: true });

    admins = (data ?? []).map((row) => ({
      id: row.id,
      email: row.email,
      fullName: row.full_name ?? null,
      isYou: row.id === adminUser.id,
    }));
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <AdminMfaPanel />
      {showTeamManager && <AdminTeamManager admins={admins} />}
    </div>
  );
}

export default function AdminSecurityPage() {
  return (
    <Suspense fallback={<AdminLoadingState />}>
      <AdminShellGate allowAal1ForSecurityPage>
        <AdminSecurityBody />
      </AdminShellGate>
    </Suspense>
  );
}
