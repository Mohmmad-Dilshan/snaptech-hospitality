"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";

export interface PlatformAdminUser {
  id: string;
  email: string;
  mfaEnrolled: boolean;
  aal: "aal1" | "aal2";
}

/**
 * Verifies user is signed in AND has is_platform_admin = true.
 * If the admin has enrolled a verified TOTP factor, strictly enforces AAL2 (2FA verified).
 */
export async function getVerifiedPlatformAdmin(): Promise<PlatformAdminUser | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }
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

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const hasVerifiedTotp = (factors?.totp ?? []).some((f) => f.status === "verified");

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const currentAal: "aal1" | "aal2" =
    aalData?.currentLevel === "aal2" ? "aal2" : "aal1";

  // If 2FA is enrolled, password-only sessions (aal1) are blocked from privileged actions.
  if (hasVerifiedTotp && currentAal !== "aal2") {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    mfaEnrolled: hasVerifiedTotp,
    aal: currentAal,
  };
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
  revalidatePath("/admin/audit-logs");
  return {
    ok: true,
    message: `Organization marked ${nextStatus}.`,
  };
}
