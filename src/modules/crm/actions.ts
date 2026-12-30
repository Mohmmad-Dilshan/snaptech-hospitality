"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import {
  DEFAULT_LOYALTY_CONFIG,
  computeLoyaltyProgress,
  normalizePhoneKey,
  type MainMenuOrderMode,
} from "@/modules/crm/loyalty";
import { parseGuestFromNotes } from "@/modules/crm/parse-guests";

const loyaltyBioSchema = z.object({
  mainMenuOrderMode: z.enum(["view_only", "takeaway"]),
  loyaltyEnabled: z.boolean(),
  loyaltyTargetOrders: z.coerce.number().int().min(2).max(500),
  loyaltyRewardLabel: z.string().trim().min(2).max(60),
});

const redeemSchema = z.object({
  phone: z.string().trim().min(7).max(20),
  guestName: z.string().trim().max(80).optional(),
});

const REDEEM_ALLOWED_ROLES = new Set(["owner", "admin", "manager", "cashier"]);

export interface LoyaltyActionResult {
  ok: boolean;
  message: string;
}

export async function saveLoyaltyAndBioSettingsAction(input: {
  mainMenuOrderMode: MainMenuOrderMode;
  loyaltyEnabled: boolean;
  loyaltyTargetOrders: number;
  loyaltyRewardLabel: string;
}): Promise<LoyaltyActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Workspace not found." };
  }
  if (ctx.roleKey !== "owner" && ctx.roleKey !== "admin") {
    return { ok: false, message: "Only an Owner or Admin can update these settings." };
  }

  const parsed = loyaltyBioSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid settings.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("business_profiles")
    .upsert(
      {
        organization_id: ctx.organizationId,
        main_menu_order_mode: parsed.data.mainMenuOrderMode,
        loyalty_enabled: parsed.data.loyaltyEnabled,
        loyalty_target_orders: parsed.data.loyaltyTargetOrders,
        loyalty_reward_label: parsed.data.loyaltyRewardLabel,
      },
      { onConflict: "organization_id" },
    );

  if (error) {
    return {
      ok: false,
      message:
        "Run migration 0016_bio_mode_and_loyalty.sql in Supabase SQL Editor first to save these settings.",
    };
  }

  revalidatePath("/dashboard/crm");
  revalidatePath("/dashboard/settings");
  revalidatePath("/customer");
  return {
    ok: true,
    message: "Saved! Instagram bio menu mode & loyalty rewards are now live.",
  };
}

export async function redeemLoyaltyRewardAction(input: {
  phone: string;
  guestName?: string;
}): Promise<LoyaltyActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Workspace not found." };
  }
  if (!ctx.roleKey || !REDEEM_ALLOWED_ROLES.has(ctx.roleKey)) {
    return { ok: false, message: "Only Owner, Admin, Manager, or Cashier can redeem rewards." };
  }

  const parsed = redeemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid guest phone number." };
  }

  const phoneKey = normalizePhoneKey(parsed.data.phone);
  if (!phoneKey) {
    return { ok: false, message: "A valid 10-digit mobile number is required to redeem." };
  }

  const supabase = await createSupabaseServerClient();
  const [settingsRes, ordersRes, redemptionsRes] = await Promise.all([
    supabase
      .from("business_profiles")
      .select("loyalty_enabled, loyalty_target_orders, loyalty_reward_label")
      .eq("organization_id", ctx.organizationId)
      .maybeSingle(),
    supabase
      .from("orders")
      .select("status, customer_notes")
      .eq("organization_id", ctx.organizationId)
      .neq("status", "cancelled")
      .ilike("customer_notes", `%${phoneKey.slice(-4)}%`)
      .limit(2000),
    supabase
      .from("loyalty_redemptions")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", ctx.organizationId)
      .eq("phone_key", phoneKey),
  ]);

  if (redemptionsRes.error) {
    return {
      ok: false,
      message:
        "Run migration 0017_loyalty_redemptions_and_scale.sql in Supabase SQL Editor to enable redemption tracking.",
    };
  }

  if (settingsRes.error || !settingsRes.data?.loyalty_enabled) {
    return { ok: false, message: "Loyalty rewards are currently turned off." };
  }

  const targetOrders = Number(
    settingsRes.data.loyalty_target_orders ?? DEFAULT_LOYALTY_CONFIG.targetOrders,
  );
  const rewardLabel =
    settingsRes.data.loyalty_reward_label?.trim() || DEFAULT_LOYALTY_CONFIG.rewardLabel;

  let orderCount = 0;
  for (const row of ordersRes.data ?? []) {
    const guest = parseGuestFromNotes(row.customer_notes);
    if (normalizePhoneKey(guest.phone) === phoneKey) {
      orderCount += 1;
    }
  }

  const redeemedCount = redemptionsRes.count ?? 0;
  const progress = computeLoyaltyProgress(orderCount, targetOrders, rewardLabel, redeemedCount);
  if (!progress.unlocked) {
    return {
      ok: false,
      message: `No reward available yet (${progress.remainingOrders} more orders needed).`,
    };
  }

  const { error: insertError } = await supabase.from("loyalty_redemptions").insert({
    organization_id: ctx.organizationId,
    phone_key: phoneKey,
    guest_name: parsed.data.guestName?.trim() || null,
    reward_label: rewardLabel,
    orders_at_redemption: orderCount,
    redeemed_by: ctx.userId,
  });

  if (insertError) {
    return { ok: false, message: "Could not record reward redemption. Please retry." };
  }

  revalidatePath("/dashboard/crm");
  revalidatePath("/customer");
  return {
    ok: true,
    message: `Marked "${rewardLabel}" redeemed for ${parsed.data.guestName?.trim() || phoneKey}.`,
  };
}

const waterServiceSchema = z.object({
  mode: z.enum(["free_only", "both", "paid_only"]),
  bottleLabel: z.string().trim().min(2).max(50),
  bottlePriceRupees: z.coerce.number().min(0).max(1000),
});

export async function saveWaterServiceSettingsAction(input: {
  mode: "free_only" | "both" | "paid_only";
  bottleLabel: string;
  bottlePriceRupees: number;
}): Promise<LoyaltyActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Workspace not found." };
  }
  if (
    ctx.roleKey !== "owner" &&
    ctx.roleKey !== "admin" &&
    ctx.roleKey !== "manager"
  ) {
    return {
      ok: false,
      message: "Only an Owner, Admin, or Manager can update water settings.",
    };
  }

  const parsed = waterServiceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid water settings.",
    };
  }

  const bottlePriceMinorUnits = Math.round(parsed.data.bottlePriceRupees * 100);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("business_profiles").upsert(
    {
      organization_id: ctx.organizationId,
      water_service_mode: parsed.data.mode,
      water_bottle_label: parsed.data.bottleLabel,
      water_bottle_price_minor_units: bottlePriceMinorUnits,
    },
    { onConflict: "organization_id" },
  );

  if (error) {
    return {
      ok: false,
      message:
        "Run migration 0019_water_service_settings.sql in Supabase SQL Editor first to save these settings.",
    };
  }

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/orders");
  revalidatePath("/customer");
  return { ok: true, message: "Water service settings saved." };
}
