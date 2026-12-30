"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import {
  getPlatformFeatureFlags,
  isValidPlanCode,
} from "@/modules/features/flags";
import { isValidBillingCycle } from "@/modules/subscriptions/plan-utils";

export interface SubscriptionActionResult {
  ok: boolean;
  message: string;
}

export async function requestPlanUpgradeAction(
  requestedPlanCode: string,
  note?: string,
  billingCycle = "1m",
): Promise<SubscriptionActionResult> {
  const flags = await getPlatformFeatureFlags();
  if (!flags.plan_upgrades) {
    return {
      ok: false,
      message: "Self-service plan upgrades are currently turned off by Snaptech Admin.",
    };
  }

  if (!isValidPlanCode(requestedPlanCode)) {
    return { ok: false, message: "Please pick a valid plan." };
  }
  const cleanCycle = isValidBillingCycle(billingCycle) ? billingCycle : "1m";

  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Workspace not found." };
  }

  if (ctx.roleKey !== "owner" && ctx.roleKey !== "admin") {
    return { ok: false, message: "Only an Owner or Admin can request a plan change." };
  }

  const supabase = await createSupabaseServerClient();
  const cleanNote = typeof note === "string" ? note.trim().slice(0, 300) : "";

  const basePayload = {
    organization_id: ctx.organizationId,
    requested_by: ctx.userId,
    requested_plan_code: requestedPlanCode,
    status: "pending",
    note: cleanNote || null,
  };

  let { error } = await supabase
    .from("plan_upgrade_requests")
    .insert({ ...basePayload, billing_cycle: cleanCycle });

  if (error?.message?.toLowerCase().includes("billing_cycle")) {
    const retry = await supabase.from("plan_upgrade_requests").insert({
      ...basePayload,
      note: `[${cleanCycle.toUpperCase()}] ${cleanNote}`.trim(),
    });
    error = retry.error;
  }

  if (error) {
    return {
      ok: false,
      message: "Run migration 0012 in Supabase to enable plan upgrade requests.",
    };
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_user_id: ctx.userId,
    action: "plan_upgrade.requested",
    entity_type: "plan_upgrade_request",
    metadata: { requested_plan_code: requestedPlanCode, billing_cycle: cleanCycle },
  });

  revalidatePath("/dashboard/subscription");
  revalidatePath("/admin");
  revalidatePath("/admin/features");
  return {
    ok: true,
    message: `Upgrade request for ${requestedPlanCode.replaceAll("_", " ")} (${cleanCycle.toUpperCase()}) sent to Snaptech Admin.`,
  };
}
