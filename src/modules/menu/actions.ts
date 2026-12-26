"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { rupeesToPaise } from "@/lib/money";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

const safeImageUrlSchema = z
  .string()
  .trim()
  .optional()
  .refine(
    (val) => !val || val.startsWith("https://") || val.startsWith("http://"),
    "Image URL must start with https:// or http://",
  );

const optionalCompareAtSchema = z
  .preprocess(
    (val) => (val === "" || val == null ? undefined : val),
    z.coerce.number().min(0, "Original / MRP price must be 0 or higher.").max(100000).optional(),
  );

const menuItemFieldsSchema = z.object({
  name: z.string().trim().min(2, "Item name is required.").max(100),
  categoryName: z.string().trim().min(2, "Category name is required.").max(60),
  priceRupees: z.coerce.number().min(0, "Price must be 0 or higher.").max(100000),
  compareAtPriceRupees: optionalCompareAtSchema,
  dietaryType: z.enum(["veg", "non_veg", "egg", "vegan"]).default("veg"),
  description: z.string().trim().max(300).optional(),
  imageUrl: safeImageUrlSchema,
  gstPercent: z.coerce.number().min(0).max(28).default(5),
  prepTimeMinutes: z.coerce.number().int().min(0).max(240).default(10),
  badgeLabel: z.string().trim().max(30).optional(),
  isFeatured: z.boolean().default(false),
});

export interface ActionResult {
  ok: boolean;
  message: string;
}

function isMissingOfferColumnError(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes("compare_at_price_minor_units") || lower.includes("badge_label");
}

function parseMenuFormData(formData: FormData) {
  return menuItemFieldsSchema.safeParse({
    name: formData.get("name"),
    categoryName: formData.get("categoryName"),
    priceRupees: formData.get("priceRupees"),
    compareAtPriceRupees: formData.get("compareAtPriceRupees"),
    dietaryType: formData.get("dietaryType") || "veg",
    description: formData.get("description") || undefined,
    imageUrl: formData.get("imageUrl") || undefined,
    gstPercent: formData.get("gstPercent") ?? 5,
    prepTimeMinutes: formData.get("prepTimeMinutes") ?? 10,
    badgeLabel: formData.get("badgeLabel") || undefined,
    isFeatured: formData.get("isFeatured") === "on" || formData.get("isFeatured") === "true",
  });
}

async function resolveCategoryId(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  organizationId: string,
  outletId: string,
  userId: string,
  categoryName: string,
): Promise<{ categoryId?: string; error?: string }> {
  let { data: menu } = await supabase
    .from("menus")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("outlet_id", outletId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!menu) {
    const { data: createdMenu, error: menuErr } = await supabase
      .from("menus")
      .insert({
        organization_id: organizationId,
        outlet_id: outletId,
        name: "Main Menu",
        created_by: userId,
      })
      .select("id")
      .single();

    if (menuErr || !createdMenu) {
      return { error: menuErr?.message ?? "Failed to create main menu." };
    }
    menu = createdMenu;
  }

  let { data: category } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("menu_id", menu.id)
    .ilike("name", categoryName)
    .limit(1)
    .maybeSingle();

  if (!category) {
    const { data: createdCat, error: catErr } = await supabase
      .from("menu_categories")
      .insert({
        organization_id: organizationId,
        menu_id: menu.id,
        name: categoryName,
      })
      .select("id")
      .single();

    if (catErr || !createdCat) {
      return { error: catErr?.message ?? "Failed to create category." };
    }
    category = createdCat;
  }

  return { categoryId: category.id };
}

function buildCompareAtPaise(priceRupees: number, compareAtPriceRupees?: number): number | null {
  if (compareAtPriceRupees == null || compareAtPriceRupees <= priceRupees) {
    return null;
  }
  return rupeesToPaise(compareAtPriceRupees);
}

export async function createMenuItemAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return {
      ok: false,
      message: "Please sign in and complete onboarding before adding menu items.",
    };
  }

  const parsed = parseMenuFormData(formData);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid menu item details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const catRes = await resolveCategoryId(
    supabase,
    ctx.organizationId,
    ctx.outletId,
    ctx.userId,
    parsed.data.categoryName,
  );
  if (!catRes.categoryId) {
    return { ok: false, message: catRes.error ?? "Failed to resolve category." };
  }

  const compareAtMinorUnits = buildCompareAtPaise(
    parsed.data.priceRupees,
    parsed.data.compareAtPriceRupees,
  );

  const basePayload = {
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    category_id: catRes.categoryId,
    name: parsed.data.name,
    description: parsed.data.description || null,
    image_url: parsed.data.imageUrl || null,
    base_price_minor_units: rupeesToPaise(parsed.data.priceRupees),
    tax_rate_basis_points: Math.round(parsed.data.gstPercent * 100),
    dietary_type: parsed.data.dietaryType,
    prep_time_minutes: parsed.data.prepTimeMinutes,
    is_featured: parsed.data.isFeatured,
    is_available: true,
  };

  let { error: itemErr } = await supabase.from("menu_items").insert({
    ...basePayload,
    compare_at_price_minor_units: compareAtMinorUnits,
    badge_label: parsed.data.badgeLabel || null,
  });

  if (itemErr && isMissingOfferColumnError(itemErr.message)) {
    if (compareAtMinorUnits != null || parsed.data.badgeLabel) {
      return {
        ok: false,
        message:
          "Please run migration 0009_menu_offer_pricing.sql in Supabase SQL Editor to enable MRP cut price and highlight badges.",
      };
    }
    const retry = await supabase.from("menu_items").insert(basePayload);
    itemErr = retry.error;
  }

  if (itemErr) {
    return { ok: false, message: itemErr.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/dashboard");
  return { ok: true, message: `"${parsed.data.name}" added to your live menu.` };
}

export async function updateMenuItemAction(
  itemId: string,
  formData: FormData,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return { ok: false, message: "Unauthorized." };
  }

  const parsed = parseMenuFormData(formData);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid menu item details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const catRes = await resolveCategoryId(
    supabase,
    ctx.organizationId,
    ctx.outletId,
    ctx.userId,
    parsed.data.categoryName,
  );
  if (!catRes.categoryId) {
    return { ok: false, message: catRes.error ?? "Failed to resolve category." };
  }

  const compareAtMinorUnits = buildCompareAtPaise(
    parsed.data.priceRupees,
    parsed.data.compareAtPriceRupees,
  );

  const basePayload = {
    category_id: catRes.categoryId,
    name: parsed.data.name,
    description: parsed.data.description || null,
    image_url: parsed.data.imageUrl || null,
    base_price_minor_units: rupeesToPaise(parsed.data.priceRupees),
    tax_rate_basis_points: Math.round(parsed.data.gstPercent * 100),
    dietary_type: parsed.data.dietaryType,
    prep_time_minutes: parsed.data.prepTimeMinutes,
    is_featured: parsed.data.isFeatured,
  };

  let { error } = await supabase
    .from("menu_items")
    .update({
      ...basePayload,
      compare_at_price_minor_units: compareAtMinorUnits,
      badge_label: parsed.data.badgeLabel || null,
    })
    .eq("id", itemId)
    .eq("organization_id", ctx.organizationId);

  if (error && isMissingOfferColumnError(error.message)) {
    if (compareAtMinorUnits != null || parsed.data.badgeLabel) {
      return {
        ok: false,
        message:
          "Please run migration 0009_menu_offer_pricing.sql in Supabase SQL Editor to enable MRP cut price and highlight badges.",
      };
    }
    const retry = await supabase
      .from("menu_items")
      .update(basePayload)
      .eq("id", itemId)
      .eq("organization_id", ctx.organizationId);
    error = retry.error;
  }

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/dashboard");
  return { ok: true, message: `"${parsed.data.name}" updated.` };
}

export async function toggleMenuItemAvailabilityAction(
  itemId: string,
  nextAvailable: boolean,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_available: nextAvailable })
    .eq("id", itemId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/menu");
  return { ok: true, message: "Availability updated." };
}

export async function deleteMenuItemAction(
  itemId: string,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("menu_items")
    .delete()
    .eq("id", itemId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/dashboard");
  return { ok: true, message: "Item deleted from menu." };
}
