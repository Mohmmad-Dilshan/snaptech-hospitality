"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";

export interface SettingsActionResult {
  ok: boolean;
  message: string;
}

const VALID_BUSINESS_TYPES = new Set([
  "restaurant",
  "cafe",
  "hotel",
  "bar",
  "cloud_kitchen",
  "bakery",
  "food_court",
  "resort",
]);

function readField(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim() : "";
}

export async function updateVenueSettingsAction(
  formData: FormData,
): Promise<SettingsActionResult> {
  const flags = await getPlatformFeatureFlags();
  if (!flags.venue_settings) {
    return {
      ok: false,
      message: "Venue settings editing is currently turned off by Snaptech Admin.",
    };
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Please complete workspace setup first." };
  }

  if (ctx.roleKey !== "owner" && ctx.roleKey !== "admin") {
    return { ok: false, message: "Only an Owner or Admin can edit venue settings." };
  }

  const businessName = readField(formData, "businessName");
  const businessType = readField(formData, "businessType") || "restaurant";
  const businessEmail = readField(formData, "businessEmail");
  const contactPhone = readField(formData, "contactPhone");
  const gstin = readField(formData, "gstin").toUpperCase();
  const outletName = readField(formData, "outletName");
  const address = readField(formData, "address");
  const city = readField(formData, "city");
  const state = readField(formData, "state");

  if (businessName.length < 2) {
    return { ok: false, message: "Business name must be at least 2 characters." };
  }

  if (!VALID_BUSINESS_TYPES.has(businessType)) {
    return { ok: false, message: "Please pick a valid business type." };
  }

  const supabase = await createSupabaseServerClient();

  const { error: orgError } = await supabase
    .from("organizations")
    .update({ name: businessName, business_type: businessType })
    .eq("id", ctx.organizationId);

  if (orgError) {
    return { ok: false, message: orgError.message };
  }

  const { error: profileError } = await supabase.from("business_profiles").upsert(
    {
      organization_id: ctx.organizationId,
      business_email: businessEmail || null,
      contact_phone: contactPhone || null,
      gstin: gstin || null,
      address_line_1: address || null,
      city: city || null,
      state: state || null,
    },
    { onConflict: "organization_id" },
  );

  if (profileError) {
    return { ok: false, message: profileError.message };
  }

  if (ctx.outletId && outletName.length >= 2) {
    const { error: outletError } = await supabase
      .from("outlets")
      .update({
        name: outletName,
        address: address || null,
        city: city || null,
        state: state || null,
        phone: contactPhone || null,
      })
      .eq("id", ctx.outletId)
      .eq("organization_id", ctx.organizationId);

    if (outletError) {
      return { ok: false, message: outletError.message };
    }
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    actor_user_id: ctx.userId,
    action: "venue_settings.updated",
    entity_type: "organization",
    entity_id: ctx.organizationId,
    metadata: { business_name: businessName, business_type: businessType },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  return { ok: true, message: "Venue settings saved." };
}
