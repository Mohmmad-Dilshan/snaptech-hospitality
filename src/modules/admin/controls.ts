"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import {
  getVerifiedPlatformAdmin,
  type AdminActionResult,
} from "@/modules/admin/actions";
import {
  isValidFeatureKey,
  isValidPlanCode,
  type PlatformFeatureKey,
  type ValidPlanCode,
} from "@/modules/features/flags";

function forbiddenResult(): AdminActionResult {
  return {
    ok: false,
    message: "Forbidden: Platform Admin access (and 2FA if enrolled) required.",
  };
}

function revalidateAdminAndDashboard(): void {
  revalidatePath("/admin");
  revalidatePath("/admin/features");
  revalidatePath("/admin/organizations");
  revalidatePath("/admin/audit-logs");
  revalidatePath("/dashboard/staff");
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/subscription");
}

export async function setPlatformFeatureFlagAction(
  key: PlatformFeatureKey,
  isEnabled: boolean,
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!isValidFeatureKey(key)) {
    return { ok: false, message: "Invalid feature flag key." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("platform_feature_flags").upsert(
    {
      key,
      is_enabled: isEnabled,
      updated_by: adminUser.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  if (error) {
    return {
      ok: false,
      message: "Run migration 0012 in Supabase SQL Editor first to enable persistent toggles.",
    };
  }

  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: isEnabled ? "feature_flag.enabled" : "feature_flag.disabled",
    entity_type: "platform_feature_flag",
    metadata: { key, is_enabled: isEnabled, actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidateAdminAndDashboard();
  return {
    ok: true,
    message: `${key.replaceAll("_", " ")} turned ${isEnabled ? "ON" : "OFF"}.`,
  };
}

export async function setOrganizationPlanAction(
  organizationId: string,
  planCode: ValidPlanCode,
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!organizationId || !isValidPlanCode(planCode)) {
    return { ok: false, message: "Invalid organization or plan code." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("organizations")
    .update({ plan_code: planCode })
    .eq("id", organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_user_id: adminUser.id,
    action: "organization.plan_changed",
    entity_type: "organization",
    entity_id: organizationId,
    metadata: { plan_code: planCode, actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidateAdminAndDashboard();
  return {
    ok: true,
    message: `Organization plan updated to ${planCode.replaceAll("_", " ")}.`,
  };
}

export async function setOrganizationOnlinePaymentsAction(
  organizationId: string,
  enabled: boolean,
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!organizationId) {
    return { ok: false, message: "Missing organization ID." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("organizations")
    .update({ online_payments_enabled: enabled })
    .eq("id", organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_user_id: adminUser.id,
    action: enabled
      ? "organization.online_payments_enabled"
      : "organization.online_payments_disabled",
    entity_type: "organization",
    entity_id: organizationId,
    metadata: { enabled, actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidateAdminAndDashboard();
  return {
    ok: true,
    message: `Online payments turned ${enabled ? "ON" : "OFF"} for this business.`,
  };
}

export async function reviewPlanUpgradeRequestAction(
  requestId: string,
  decision: "approved" | "rejected",
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!requestId || (decision !== "approved" && decision !== "rejected")) {
    return { ok: false, message: "Invalid request or decision." };
  }

  const admin = createSupabaseAdminClient();
  const { data: reqRow, error: fetchError } = await admin
    .from("plan_upgrade_requests")
    .select("id, organization_id, requested_plan_code, status")
    .eq("id", requestId)
    .maybeSingle();

  if (fetchError || !reqRow) {
    return { ok: false, message: "Upgrade request not found." };
  }

  if (reqRow.status !== "pending") {
    return { ok: false, message: `Request is already ${reqRow.status}.` };
  }

  const { error: updateError } = await admin
    .from("plan_upgrade_requests")
    .update({
      status: decision,
      reviewed_by: adminUser.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (updateError) {
    return { ok: false, message: updateError.message };
  }

  if (decision === "approved" && isValidPlanCode(reqRow.requested_plan_code)) {
    const { error: orgError } = await admin
      .from("organizations")
      .update({ plan_code: reqRow.requested_plan_code })
      .eq("id", reqRow.organization_id);

    if (orgError) {
      return { ok: false, message: orgError.message };
    }
  }

  await admin.from("audit_logs").insert({
    organization_id: reqRow.organization_id,
    actor_user_id: adminUser.id,
    action: `plan_upgrade.${decision}`,
    entity_type: "plan_upgrade_request",
    entity_id: requestId,
    metadata: {
      requested_plan_code: reqRow.requested_plan_code,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  revalidateAdminAndDashboard();
  return {
    ok: true,
    message:
      decision === "approved"
        ? `Approved and upgraded organization to ${reqRow.requested_plan_code.replaceAll("_", " ")}.`
        : "Upgrade request rejected.",
  };
}

export async function addPlatformAdminByEmailAction(
  rawEmail: string,
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  const email = rawEmail.trim().toLowerCase();
  if (!email?.includes("@")) {
    return { ok: false, message: "Enter a valid email address." };
  }

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("user_profiles")
    .select("id, email, full_name, is_platform_admin")
    .eq("email", email)
    .maybeSingle();

  let targetId = profile?.id ?? null;
  let targetName = profile?.full_name ?? email;

  if (!targetId) {
    const { data: usersPage } = await admin.auth.admin.listUsers({ perPage: 200 });
    const matched = (usersPage?.users ?? []).find(
      (u) => u.email?.toLowerCase() === email,
    );
    if (!matched) {
      return {
        ok: false,
        message: "No account found with that email yet. Ask them to register at /register first.",
      };
    }
    targetId = matched.id;
    const metaName = matched.user_metadata?.full_name;
    targetName = typeof metaName === "string" && metaName.trim() ? metaName.trim() : email;
  }

  const { error } = await admin.from("user_profiles").upsert(
    {
      id: targetId,
      email,
      full_name: targetName,
      is_platform_admin: true,
    },
    { onConflict: "id" },
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "platform_admin.added",
    entity_type: "user_profile",
    entity_id: targetId,
    metadata: { email, actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidatePath("/admin/security");
  revalidatePath("/admin/audit-logs");
  return { ok: true, message: `${email} is now a Master Admin.` };
}

export async function removePlatformAdminAction(
  targetUserId: string,
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!targetUserId) {
    return { ok: false, message: "Missing user ID." };
  }

  if (targetUserId === adminUser.id) {
    return { ok: false, message: "You cannot remove your own Master Admin access." };
  }

  const admin = createSupabaseAdminClient();
  const { count } = await admin
    .from("user_profiles")
    .select("id", { count: "exact", head: true })
    .eq("is_platform_admin", true);

  if ((count ?? 0) <= 1) {
    return { ok: false, message: "At least one Master Admin must remain active." };
  }

  const { error } = await admin
    .from("user_profiles")
    .update({ is_platform_admin: false })
    .eq("id", targetUserId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "platform_admin.removed",
    entity_type: "user_profile",
    entity_id: targetUserId,
    metadata: { actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidatePath("/admin/security");
  revalidatePath("/admin/audit-logs");
  return { ok: true, message: "Removed Master Admin access." };
}
