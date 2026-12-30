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

type ParsedMenuItem = z.infer<typeof menuItemFieldsSchema>;

function buildMenuWritePayload(data: ParsedMenuItem, categoryId: string) {
  const compareAtMinorUnits = buildCompareAtPaise(
    data.priceRupees,
    data.compareAtPriceRupees,
  );
  const basePayload = {
    category_id: categoryId,
    name: data.name,
    description: data.description || null,
    image_url: data.imageUrl || null,
    base_price_minor_units: rupeesToPaise(data.priceRupees),
    tax_rate_basis_points: Math.round(data.gstPercent * 100),
    dietary_type: data.dietaryType,
    prep_time_minutes: data.prepTimeMinutes,
    is_featured: data.isFeatured,
  };
  const extendedPayload = {
    ...basePayload,
    compare_at_price_minor_units: compareAtMinorUnits,
    badge_label: data.badgeLabel || null,
  };
  const usesOfferColumns = compareAtMinorUnits != null || Boolean(data.badgeLabel);
  return { basePayload, extendedPayload, usesOfferColumns };
}

async function prepareMenuItemWrite(
  formData: FormData,
  missingAuthMessage: string,
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return { ok: false as const, error: missingAuthMessage };
  }

  const parsed = parseMenuFormData(formData);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid menu item details.",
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
    return { ok: false as const, error: catRes.error ?? "Failed to resolve category." };
  }

  return {
    ok: true as const,
    organizationId: ctx.organizationId,
    outletId: ctx.outletId,
    supabase,
    data: parsed.data,
    ...buildMenuWritePayload(parsed.data, catRes.categoryId),
  };
}

const MISSING_MIGRATION_MESSAGE =
  "Please run migration 0009_menu_offer_pricing.sql in Supabase SQL Editor to enable MRP cut price and highlight badges.";

export async function createMenuItemAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const prepared = await prepareMenuItemWrite(
    formData,
    "Please sign in and complete onboarding before adding menu items.",
  );
  if (!prepared.ok) {
    return { ok: false, message: prepared.error };
  }

  const { organizationId, outletId, supabase, data, basePayload, extendedPayload, usesOfferColumns } =
    prepared;
  const scope = {
    organization_id: organizationId,
    outlet_id: outletId,
    is_available: true,
  };

  let { error: itemErr } = await supabase
    .from("menu_items")
    .insert({ ...scope, ...extendedPayload });

  if (itemErr && isMissingOfferColumnError(itemErr.message)) {
    if (usesOfferColumns) {
      return { ok: false, message: MISSING_MIGRATION_MESSAGE };
    }
    const retry = await supabase
      .from("menu_items")
      .insert({ ...scope, ...basePayload });
    itemErr = retry.error;
  }

  if (itemErr) {
    return { ok: false, message: itemErr.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/dashboard");
  revalidatePath("/customer");
  return { ok: true, message: `"${data.name}" added to your live menu.` };
}

export async function updateMenuItemAction(
  itemId: string,
  formData: FormData,
): Promise<ActionResult> {
  const prepared = await prepareMenuItemWrite(formData, "Unauthorized.");
  if (!prepared.ok) {
    return { ok: false, message: prepared.error };
  }

  const { organizationId, supabase, data, basePayload, extendedPayload, usesOfferColumns } = prepared;
  let { error } = await supabase
    .from("menu_items")
    .update(extendedPayload)
    .eq("id", itemId)
    .eq("organization_id", organizationId);

  if (error && isMissingOfferColumnError(error.message)) {
    if (usesOfferColumns) {
      return { ok: false, message: MISSING_MIGRATION_MESSAGE };
    }
    const retry = await supabase
      .from("menu_items")
      .update(basePayload)
      .eq("id", itemId)
      .eq("organization_id", organizationId);
    error = retry.error;
  }

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/dashboard");
  revalidatePath("/customer");
  return { ok: true, message: `"${data.name}" updated.` };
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
  revalidatePath("/customer");
  return { ok: true, message: "Availability updated." };
}

export async function toggleMenuItemFeaturedAction(
  itemId: string,
  nextFeatured: boolean,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_featured: nextFeatured })
    .eq("id", itemId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/customer");
  return {
    ok: true,
    message: nextFeatured ? "Marked as Special / Featured." : "Removed from Specials.",
  };
}

export async function duplicateMenuItemAction(
  itemId: string,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const full = await supabase
    .from("menu_items")
    .select(
      "category_id, name, description, image_url, base_price_minor_units, compare_at_price_minor_units, tax_rate_basis_points, dietary_type, prep_time_minutes, badge_label, is_featured",
    )
    .eq("id", itemId)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  let src: Record<string, unknown> | null = full.data;
  let missingOfferCols = false;
  if (full.error && isMissingOfferColumnError(full.error.message)) {
    missingOfferCols = true;
    const basic = await supabase
      .from("menu_items")
      .select(
        "category_id, name, description, image_url, base_price_minor_units, tax_rate_basis_points, dietary_type, prep_time_minutes, is_featured",
      )
      .eq("id", itemId)
      .eq("organization_id", ctx.organizationId)
      .maybeSingle();
    src = basic.data;
  }

  if (!src) {
    return { ok: false, message: "Dish not found." };
  }

  const copyName = `${String(src.name)} (Copy)`.slice(0, 100);
  const insertRow: Record<string, unknown> = {
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    category_id: src.category_id,
    name: copyName,
    description: src.description ?? null,
    image_url: src.image_url ?? null,
    base_price_minor_units: src.base_price_minor_units,
    tax_rate_basis_points: src.tax_rate_basis_points,
    dietary_type: src.dietary_type,
    prep_time_minutes: src.prep_time_minutes,
    is_featured: src.is_featured,
    is_available: true,
  };
  if (!missingOfferCols) {
    insertRow.compare_at_price_minor_units = src.compare_at_price_minor_units ?? null;
    insertRow.badge_label = src.badge_label ?? null;
  }

  const { error } = await supabase.from("menu_items").insert(insertRow);
  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/dashboard");
  revalidatePath("/customer");
  return { ok: true, message: `Duplicated as "${copyName}". Tap Edit to customize.` };
}

export async function bulkSetMenuAvailabilityAction(
  itemIds: readonly string[],
  nextAvailable: boolean,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }
  const cleanIds = itemIds.filter((id) => typeof id === "string" && id.length > 0).slice(0, 200);
  if (cleanIds.length === 0) {
    return { ok: false, message: "No dishes selected." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_available: nextAvailable })
    .in("id", cleanIds)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/customer");
  return {
    ok: true,
    message: `Marked ${cleanIds.length} ${cleanIds.length === 1 ? "dish" : "dishes"} as ${nextAvailable ? "Available" : "Sold out"}.`,
  };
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
  revalidatePath("/customer");
  return { ok: true, message: "Item deleted from menu." };
}

const categoryNameSchema = z
  .string()
  .trim()
  .min(2, "Category name must be at least 2 characters.")
  .max(60, "Category name must be 60 characters or fewer.");

function revalidateMenuPaths(): void {
  revalidatePath("/dashboard/menu");
  revalidatePath("/customer");
}

export async function createMenuCategoryAction(rawName: string): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return { ok: false, message: "Unauthorized." };
  }

  const parsed = categoryNameSchema.safeParse(rawName);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid category name." };
  }

  const supabase = await createSupabaseServerClient();
  const existing = await supabase
    .from("menu_categories")
    .select("id")
    .eq("organization_id", ctx.organizationId)
    .ilike("name", parsed.data)
    .limit(1)
    .maybeSingle();

  if (existing.data) {
    return { ok: false, message: `Category "${parsed.data}" already exists.` };
  }

  const resolved = await resolveCategoryId(
    supabase,
    ctx.organizationId,
    ctx.outletId,
    ctx.userId,
    parsed.data,
  );
  if (resolved.error || !resolved.categoryId) {
    return { ok: false, message: resolved.error ?? "Could not create category." };
  }

  // Place newly created category at the end of the current order.
  const { count } = await supabase
    .from("menu_categories")
    .select("id", { head: true, count: "exact" })
    .eq("organization_id", ctx.organizationId);

  if (typeof count === "number" && count > 1) {
    await supabase
      .from("menu_categories")
      .update({ sort_order: count - 1 })
      .eq("id", resolved.categoryId)
      .eq("organization_id", ctx.organizationId);
  }

  revalidateMenuPaths();
  return { ok: true, message: `Category "${parsed.data}" added.` };
}

export async function renameMenuCategoryAction(
  categoryId: string,
  rawName: string,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const parsed = categoryNameSchema.safeParse(rawName);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid category name." };
  }

  const supabase = await createSupabaseServerClient();
  const duplicate = await supabase
    .from("menu_categories")
    .select("id")
    .eq("organization_id", ctx.organizationId)
    .ilike("name", parsed.data)
    .neq("id", categoryId)
    .limit(1)
    .maybeSingle();

  if (duplicate.data) {
    return { ok: false, message: `Another category is already named "${parsed.data}".` };
  }

  const { error } = await supabase
    .from("menu_categories")
    .update({ name: parsed.data })
    .eq("id", categoryId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateMenuPaths();
  return { ok: true, message: `Renamed to "${parsed.data}".` };
}

export async function toggleMenuCategoryActiveAction(
  categoryId: string,
  nextActive: boolean,
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("menu_categories")
    .update({ is_active: nextActive })
    .eq("id", categoryId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateMenuPaths();
  return {
    ok: true,
    message: nextActive ? "Category visible on QR menu." : "Category hidden from QR menu.",
  };
}

export async function reorderMenuCategoriesAction(
  orderedCategoryIds: readonly string[],
): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const cleanIds = orderedCategoryIds
    .filter((id) => typeof id === "string" && id.length > 0)
    .slice(0, 100);
  if (cleanIds.length === 0) {
    return { ok: false, message: "No categories to reorder." };
  }

  const supabase = await createSupabaseServerClient();
  const updates = cleanIds.map((id, idx) =>
    supabase
      .from("menu_categories")
      .update({ sort_order: idx })
      .eq("id", id)
      .eq("organization_id", ctx.organizationId),
  );

  const results = await Promise.all(updates);
  const failed = results.find((res) => res.error);
  if (failed?.error) {
    return { ok: false, message: failed.error.message };
  }

  revalidateMenuPaths();
  return { ok: true, message: "Category order updated." };
}

export async function deleteMenuCategoryAction(categoryId: string): Promise<ActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { count, error: countErr } = await supabase
    .from("menu_items")
    .select("id", { head: true, count: "exact" })
    .eq("category_id", categoryId)
    .eq("organization_id", ctx.organizationId);

  if (countErr) {
    return { ok: false, message: countErr.message };
  }
  if ((count ?? 0) > 0) {
    const noun = count === 1 ? "dish" : "dishes";
    return {
      ok: false,
      message: `Cannot delete: move or delete the ${count} ${noun} inside this category first.`,
    };
  }

  const { error } = await supabase
    .from("menu_categories")
    .delete()
    .eq("id", categoryId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateMenuPaths();
  return { ok: true, message: "Empty category deleted." };
}

