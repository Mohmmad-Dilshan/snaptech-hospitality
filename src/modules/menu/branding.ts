"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { buildWhatsAppHref, isSafeHttpUrl } from "@/lib/social/links";
import { getAuthenticatedContext } from "@/modules/auth/session";

export interface BrandingActionResult {
  ok: boolean;
  message: string;
}

function readField(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim() : "";
}

function validateOptionalUrl(url: string, label: string): string | null {
  if (!url) return null;
  return isSafeHttpUrl(url) ? null : `${label} must start with https:// or http://.`;
}

export async function saveMenuBrandingAction(
  formData: FormData,
): Promise<BrandingActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Please finish workspace setup first." };
  }

  const allowed = ctx.roleKey === "owner" || ctx.roleKey === "admin" || ctx.roleKey === "manager";
  if (!allowed) {
    return { ok: false, message: "Only an Owner, Admin, or Manager can update the menu banner." };
  }

  const bannerUrl = readField(formData, "bannerUrl");
  const logoUrl = readField(formData, "logoUrl");
  const promoText = readField(formData, "promoBannerText").slice(0, 120);
  const instagramUrl = readField(formData, "instagramUrl");
  const facebookUrl = readField(formData, "facebookUrl");
  const mapsUrl = readField(formData, "mapsUrl");
  const whatsappRaw = readField(formData, "whatsappNumber");

  const checks = [
    validateOptionalUrl(bannerUrl, "Banner link"),
    validateOptionalUrl(logoUrl, "Logo link"),
    validateOptionalUrl(instagramUrl, "Instagram link"),
    validateOptionalUrl(facebookUrl, "Facebook link"),
    validateOptionalUrl(mapsUrl, "Google Maps link"),
  ];
  const firstErr = checks.find(Boolean);
  if (firstErr) return { ok: false, message: firstErr };

  if (whatsappRaw && !buildWhatsAppHref(whatsappRaw)) {
    return { ok: false, message: "Enter a valid 10-digit WhatsApp number (or full wa.me link)." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("business_profiles").upsert(
    {
      organization_id: ctx.organizationId,
      banner_url: bannerUrl || null,
      logo_url: logoUrl || null,
      promo_banner_text: promoText || null,
      instagram_url: instagramUrl || null,
      facebook_url: facebookUrl || null,
      whatsapp_number: whatsappRaw || null,
      maps_url: mapsUrl || null,
    },
    { onConflict: "organization_id" },
  );

  if (error) {
    return {
      ok: false,
      message: "Run migration 0014_venue_banner_and_promo.sql in Supabase first to save banner & social links.",
    };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/customer");
  return { ok: true, message: "Menu banner & social links updated live on your QR menu!" };
}
