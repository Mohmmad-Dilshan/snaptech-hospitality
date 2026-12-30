"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getVerifiedPlatformAdmin } from "@/modules/admin/actions";
import { getAuthenticatedContext } from "@/modules/auth/session";
import {
  clampOrderRateLimit,
  generateTablePin,
  normalizeTablePin,
  type OrderSecurityConfig,
} from "@/modules/orders/security";

const SECURITY_ROLES = new Set(["owner", "admin", "manager"]);

const orderSecuritySchema = z.object({
  tablePinEnabled: z.boolean(),
  tablePinCode: z.string().trim().max(10).nullable().optional(),
  orderRateLimitPerMin: z.coerce.number().int().min(2).max(60),
});

export interface OrderSecurityActionResult {
  ok: boolean;
  message: string;
  config?: OrderSecurityConfig;
}

function revalidateSecurityPaths(orgId?: string): void {
  revalidatePath("/dashboard/crm");
  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard/settings");
  revalidatePath("/customer");
  revalidatePath("/admin/organizations");
  if (orgId) {
    revalidatePath(`/admin/organizations/${orgId}`);
  }
}

export async function saveBusinessOrderSecurityAction(input: {
  tablePinEnabled: boolean;
  tablePinCode?: string | null;
  orderRateLimitPerMin: number;
}): Promise<OrderSecurityActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Workspace not found." };
  }
  if (!ctx.roleKey || !SECURITY_ROLES.has(ctx.roleKey)) {
    return {
      ok: false,
      message: "Only Owner, Admin, or Manager can change order security settings.",
    };
  }

  const parsed = orderSecuritySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid security settings.",
    };
  }

  let pinCode = normalizeTablePin(parsed.data.tablePinCode);
  if (parsed.data.tablePinEnabled && !pinCode) {
    pinCode = generateTablePin();
  }
  const rateLimit = clampOrderRateLimit(parsed.data.orderRateLimitPerMin);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("business_profiles")
    .upsert(
      {
        organization_id: ctx.organizationId,
        table_pin_enabled: parsed.data.tablePinEnabled,
        table_pin_code: pinCode || null,
        order_rate_limit_per_min: rateLimit,
      },
      { onConflict: "organization_id" },
    );

  if (error) {
    return {
      ok: false,
      message:
        "Run migration 0018_order_security_pin_and_limits.sql in Supabase SQL Editor first.",
    };
  }

  revalidateSecurityPaths(ctx.organizationId);
  return {
    ok: true,
    message: parsed.data.tablePinEnabled
      ? `Saved! Table PIN is ON (${pinCode}) · Rate limit ${rateLimit}/min.`
      : `Saved! Table PIN is OFF · Anti-spam limit ${rateLimit}/min active.`,
    config: {
      tablePinEnabled: parsed.data.tablePinEnabled,
      tablePinCode: pinCode || null,
      orderRateLimitPerMin: rateLimit,
    },
  };
}

export async function rotateBusinessTablePinAction(): Promise<OrderSecurityActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Workspace not found." };
  }
  if (!ctx.roleKey || !SECURITY_ROLES.has(ctx.roleKey)) {
    return { ok: false, message: "Only Owner, Admin, or Manager can rotate the PIN." };
  }

  const nextPin = generateTablePin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("business_profiles")
    .upsert(
      {
        organization_id: ctx.organizationId,
        table_pin_enabled: true,
        table_pin_code: nextPin,
      },
      { onConflict: "organization_id" },
    );

  if (error) {
    return {
      ok: false,
      message:
        "Run migration 0018_order_security_pin_and_limits.sql in Supabase SQL Editor first.",
    };
  }

  revalidateSecurityPaths(ctx.organizationId);
  return {
    ok: true,
    message: `New Table PIN generated: ${nextPin}`,
    config: {
      tablePinEnabled: true,
      tablePinCode: nextPin,
      orderRateLimitPerMin: 8,
    },
  };
}

export async function adminUpdateOrgControlsAction(input: {
  organizationId: string;
  tablePinEnabled: boolean;
  tablePinCode?: string | null;
  orderRateLimitPerMin: number;
  mainMenuOrderMode: "view_only" | "takeaway";
  loyaltyEnabled: boolean;
  loyaltyTargetOrders: number;
  loyaltyRewardLabel: string;
}): Promise<OrderSecurityActionResult> {
  const platformAdmin = await getVerifiedPlatformAdmin();
  if (!platformAdmin) {
    return {
      ok: false,
      message: "Forbidden: Platform Admin access (and 2FA if enrolled) required.",
    };
  }

  let pinCode = normalizeTablePin(input.tablePinCode);
  if (input.tablePinEnabled && !pinCode) {
    pinCode = generateTablePin();
  }
  const rateLimit = clampOrderRateLimit(input.orderRateLimitPerMin);
  const targetOrders = Math.min(500, Math.max(2, Math.floor(Number(input.loyaltyTargetOrders) || 50)));
  const rewardLabel = input.loyaltyRewardLabel.trim().slice(0, 60) || "1 Free Coffee";

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("business_profiles")
    .upsert(
      {
        organization_id: input.organizationId,
        table_pin_enabled: input.tablePinEnabled,
        table_pin_code: pinCode || null,
        order_rate_limit_per_min: rateLimit,
        main_menu_order_mode: input.mainMenuOrderMode === "takeaway" ? "takeaway" : "view_only",
        loyalty_enabled: input.loyaltyEnabled,
        loyalty_target_orders: targetOrders,
        loyalty_reward_label: rewardLabel,
      },
      { onConflict: "organization_id" },
    );

  if (error) {
    return {
      ok: false,
      message:
        "Ensure migrations 0016 & 0018 have been run in Supabase SQL Editor to save these controls.",
    };
  }

  revalidateSecurityPaths(input.organizationId);
  return {
    ok: true,
    message: `Updated order security, bio link & loyalty controls for this business.`,
    config: {
      tablePinEnabled: input.tablePinEnabled,
      tablePinCode: pinCode || null,
      orderRateLimitPerMin: rateLimit,
    },
  };
}
