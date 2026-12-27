"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import {
  getAdminAuthContext,
  type PlatformAdminUser,
} from "@/modules/admin/auth";

export type { PlatformAdminUser };

/**
 * Verifies user is signed in AND has is_platform_admin = true.
 * If the admin has enrolled a verified TOTP factor, strictly enforces AAL2 (2FA verified).
 */
export async function getVerifiedPlatformAdmin(): Promise<PlatformAdminUser | null> {
  const auth = await getAdminAuthContext();
  return auth.status === "verified" ? auth.admin : null;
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
    return {
      ok: false,
      message: "Forbidden: Platform Admin access (and 2FA if enrolled) required.",
    };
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
    action:
      nextStatus === "suspended"
        ? "organization.suspended"
        : "organization.reactivated",
    entity_type: "organization",
    entity_id: organizationId,
    metadata: { actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/organizations");
  revalidatePath(`/admin/organizations/${organizationId}`);
  revalidatePath("/admin/audit-logs");
  return {
    ok: true,
    message: `Organization marked ${nextStatus}.`,
  };
}
