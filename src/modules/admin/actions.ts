"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";

export interface PlatformAdminUser {
  id: string;
  email: string;
}

export async function getVerifiedPlatformAdmin(): Promise<PlatformAdminUser | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return null;
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("is_platform_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_platform_admin) {
    return null;
  }

  return { id: user.id, email: user.email };
}

export interface AdminActionResult {
  ok: boolean;
  message: string;
}

export async function setOrganizationStatusAction(
  organizationId: string,
  nextStatus: "active" | "suspended",
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) {
    return { ok: false, message: "Forbidden: Platform Admin access required." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("organizations")
    .update({ status: nextStatus })
    .eq("id", organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_user_id: adminUser.id,
    action: nextStatus === "suspended" ? "organization.suspended" : "organization.reactivated",
    entity_type: "organization",
    entity_id: organizationId,
    metadata: { actor_email: adminUser.email },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/organizations");
  revalidatePath("/admin/audit-logs");
  return {
    ok: true,
    message: `Organization marked ${nextStatus}.`,
  };
}
