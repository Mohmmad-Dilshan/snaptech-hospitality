"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import {
  getVerifiedPlatformAdmin,
  type AdminActionResult,
} from "@/modules/admin/actions";
import { isValidPlanCode, type ValidPlanCode } from "@/modules/features/constants";
import type { BillingCycle } from "@/modules/subscriptions/entitlements";
import {
  CYCLE_DURATION_DAYS,
  computeOrgSubscriptionLifecycle,
  computePaidPeriodEnd,
  extendExpiryDate,
  type OrgSubscriptionLifecycle,
} from "@/modules/subscriptions/lifecycle";
import { isValidBillingCycle } from "@/modules/subscriptions/plan-utils";

export interface SubscriptionAdminResult extends AdminActionResult {
  lifecycle?: OrgSubscriptionLifecycle;
  planCode?: string;
}

function forbiddenResult(): SubscriptionAdminResult {
  return {
    ok: false,
    message: "Forbidden: Platform Admin access (and 2FA if enrolled) required.",
  };
}

function revalidateSubPaths(organizationId: string): void {
  revalidatePath("/admin");
  revalidatePath("/admin/organizations");
  revalidatePath(`/admin/organizations/${organizationId}`);
  revalidatePath("/admin/audit-logs");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/subscription");
}

async function resolvePlanId(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  planCode: string,
): Promise<string | null> {
  const { data } = await admin
    .from("subscription_plans")
    .select("id")
    .eq("code", planCode)
    .maybeSingle();
  if (data?.id) return data.id;

  // Fallback to any existing seeded plan row so trial updates still work
  const fallback = await admin
    .from("subscription_plans")
    .select("id")
    .order("price_minor_units", { ascending: true })
    .limit(1)
    .maybeSingle();
  return fallback.data?.id ?? null;
}

async function loadOrgAndLatestSub(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  organizationId: string,
) {
  const [orgRes, subRes] = await Promise.all([
    admin
      .from("organizations")
      .select("id, created_at, plan_code")
      .eq("id", organizationId)
      .maybeSingle(),
    admin
      .from("subscriptions")
      .select("id, status, trial_ends_at, current_period_end, plan_id")
      .eq("organization_id", organizationId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  return { org: orgRes.data, sub: subRes.data };
}

async function upsertSubscriptionRow(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  organizationId: string,
  existingId: string | undefined,
  planId: string,
  payload: {
    status: "trialing" | "active";
    trial_ends_at: string | null;
    current_period_start: string;
    current_period_end: string | null;
  },
): Promise<{ error: { message: string } | null }> {
  if (existingId) {
    const res = await admin
      .from("subscriptions")
      .update({
        plan_id: planId,
        status: payload.status,
        trial_ends_at: payload.trial_ends_at,
        current_period_start: payload.current_period_start,
        current_period_end: payload.current_period_end,
        cancelled_at: null,
      })
      .eq("id", existingId)
      .eq("organization_id", organizationId);
    return { error: res.error };
  }

  const res = await admin.from("subscriptions").insert({
    organization_id: organizationId,
    plan_id: planId,
    status: payload.status,
    trial_ends_at: payload.trial_ends_at,
    current_period_start: payload.current_period_start,
    current_period_end: payload.current_period_end,
  });
  return { error: res.error };
}

export async function extendOrganizationTrialAction(
  organizationId: string,
  daysToAdd: number,
): Promise<SubscriptionAdminResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  const safeDays = Math.min(365, Math.max(1, Math.round(daysToAdd)));
  if (!organizationId) {
    return { ok: false, message: "Missing organization ID." };
  }

  const admin = createSupabaseAdminClient();
  const { org, sub } = await loadOrgAndLatestSub(admin, organizationId);
  if (!org) {
    return { ok: false, message: "Organization not found." };
  }

  const planId = await resolvePlanId(admin, org.plan_code ?? "free");
  if (!planId) {
    return {
      ok: false,
      message: "Run migration 0014 in Supabase SQL Editor first to seed subscription plans.",
    };
  }

  const currentLife = computeOrgSubscriptionLifecycle(org.created_at, sub ? {
    status: sub.status,
    trialEndsAt: sub.trial_ends_at,
    currentPeriodEnd: sub.current_period_end,
  } : null);

  const nextTrialEndsAt = extendExpiryDate(currentLife.endsAt, safeDays);
  const { error } = await upsertSubscriptionRow(admin, organizationId, sub?.id, planId, {
    status: "trialing",
    trial_ends_at: nextTrialEndsAt,
    current_period_start: new Date().toISOString(),
    current_period_end: null,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_user_id: adminUser.id,
    action: "organization.trial_extended",
    entity_type: "subscription",
    metadata: {
      days_added: safeDays,
      trial_ends_at: nextTrialEndsAt,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  const nextLife = computeOrgSubscriptionLifecycle(org.created_at, {
    status: "trialing",
    trialEndsAt: nextTrialEndsAt,
  });
  revalidateSubPaths(organizationId);
  return {
    ok: true,
    lifecycle: nextLife,
    message: `Trial extended by +${safeDays} days — now valid till ${nextLife.formattedEndDate} (${nextLife.daysRemaining}d left).`,
  };
}

export async function activateOrganizationPaidAction(
  organizationId: string,
  planCode: ValidPlanCode,
  cycle: BillingCycle,
): Promise<SubscriptionAdminResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!organizationId || !isValidPlanCode(planCode) || !isValidBillingCycle(cycle)) {
    return { ok: false, message: "Invalid organization, plan, or billing cycle." };
  }

  const admin = createSupabaseAdminClient();
  const { org, sub } = await loadOrgAndLatestSub(admin, organizationId);
  if (!org) {
    return { ok: false, message: "Organization not found." };
  }

  const planId = await resolvePlanId(admin, planCode);
  if (!planId) {
    return {
      ok: false,
      message: "Run migration 0014 in Supabase SQL Editor first to seed subscription plans.",
    };
  }

  const currentLife = computeOrgSubscriptionLifecycle(org.created_at, sub ? {
    status: sub.status,
    trialEndsAt: sub.trial_ends_at,
    currentPeriodEnd: sub.current_period_end,
  } : null);

  const periodEnd = computePaidPeriodEnd(
    cycle,
    sub?.current_period_end,
    currentLife.isPaidActive,
  );

  const [subRes, orgRes] = await Promise.all([
    upsertSubscriptionRow(admin, organizationId, sub?.id, planId, {
      status: "active",
      trial_ends_at: null,
      current_period_start: new Date().toISOString(),
      current_period_end: periodEnd,
    }),
    admin
      .from("organizations")
      .update({ plan_code: planCode })
      .eq("id", organizationId),
  ]);

  if (subRes.error || orgRes.error) {
    return {
      ok: false,
      message: subRes.error?.message ?? orgRes.error?.message ?? "Activation failed.",
    };
  }

  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_user_id: adminUser.id,
    action: "organization.paid_activated",
    entity_type: "subscription",
    metadata: {
      plan_code: planCode,
      billing_cycle: cycle,
      duration_days: CYCLE_DURATION_DAYS[cycle],
      period_end: periodEnd,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  const nextLife = computeOrgSubscriptionLifecycle(org.created_at, {
    status: "active",
    currentPeriodEnd: periodEnd,
  });
  revalidateSubPaths(organizationId);
  return {
    ok: true,
    lifecycle: nextLife,
    planCode,
    message: `Activated ${planCode.replaceAll("_", " ")} (${cycle.toUpperCase()}) — valid till ${nextLife.formattedEndDate} (${nextLife.daysRemaining}d left).`,
  };
}

export async function setOrganizationExpiryDateAction(
  organizationId: string,
  mode: "trialing" | "active",
  dateStr: string,
): Promise<SubscriptionAdminResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!organizationId || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { ok: false, message: "Please select a valid expiry date." };
  }

  const endIso = `${dateStr}T23:59:59+05:30`;
  const parsedMs = new Date(endIso).getTime();
  if (Number.isNaN(parsedMs)) {
    return { ok: false, message: "Invalid expiry date." };
  }
  const normalizedIso = new Date(parsedMs).toISOString();

  const admin = createSupabaseAdminClient();
  const { org, sub } = await loadOrgAndLatestSub(admin, organizationId);
  if (!org) {
    return { ok: false, message: "Organization not found." };
  }

  const planId = await resolvePlanId(admin, org.plan_code ?? "free");
  if (!planId) {
    return {
      ok: false,
      message: "Run migration 0014 in Supabase SQL Editor first to seed subscription plans.",
    };
  }

  const { error } = await upsertSubscriptionRow(admin, organizationId, sub?.id, planId, {
    status: mode,
    trial_ends_at: mode === "trialing" ? normalizedIso : null,
    current_period_start: new Date().toISOString(),
    current_period_end: mode === "active" ? normalizedIso : null,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_user_id: adminUser.id,
    action: "organization.expiry_updated",
    entity_type: "subscription",
    metadata: {
      mode,
      ends_at: normalizedIso,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  const nextLife = computeOrgSubscriptionLifecycle(org.created_at, {
    status: mode,
    trialEndsAt: mode === "trialing" ? normalizedIso : null,
    currentPeriodEnd: mode === "active" ? normalizedIso : null,
  });
  revalidateSubPaths(organizationId);
  return {
    ok: true,
    lifecycle: nextLife,
    message: `Expiry updated to ${nextLife.formattedEndDate} (${mode === "active" ? "Paid" : "Trial"}).`,
  };
}
