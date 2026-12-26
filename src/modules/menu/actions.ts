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

const createMenuItemSchema = z.object({
  name: z.string().trim().min(2, "Item name is required.").max(100),
  categoryName: z.string().trim().min(2, "Category name is required.").max(60),
  priceRupees: z.coerce.number().min(0, "Price must be 0 or higher.").max(100000),
  dietaryType: z.enum(["veg", "non_veg", "egg", "vegan"]).default("veg"),
  description: z.string().trim().max(300).optional(),
  imageUrl: safeImageUrlSchema,
  gstPercent: z.coerce.number().min(0).max(28).default(5),
});

export interface ActionResult {
  ok: boolean;
  message: string;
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

  const parsed = createMenuItemSchema.safeParse({
    name: formData.get("name"),
    categoryName: formData.get("categoryName"),
    priceRupees: formData.get("priceRupees"),
    dietaryType: formData.get("dietaryType") || "veg",
    description: formData.get("description") || undefined,
    imageUrl: formData.get("imageUrl") || undefined,
    gstPercent: formData.get("gstPercent") || 5,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid menu item details.",
    };
  }

  const supabase = await createSupabaseServerClient();

  let { data: menu } = await supabase
    .from("menus")
    .select("id")
    .eq("organization_id", ctx.organizationId)
    .eq("outlet_id", ctx.outletId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!menu) {
    const { data: createdMenu, error: menuErr } = await supabase
      .from("menus")
      .insert({
        organization_id: ctx.organizationId,
        outlet_id: ctx.outletId,
        name: "Main Menu",
        created_by: ctx.userId,
      })
      .select("id")
      .single();

    if (menuErr || !createdMenu) {
      return { ok: false, message: menuErr?.message ?? "Failed to create main menu." };
    }
    menu = createdMenu;
  }

  let { data: category } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("organization_id", ctx.organizationId)
    .eq("menu_id", menu.id)
    .ilike("name", parsed.data.categoryName)
    .limit(1)
    .maybeSingle();

  if (!category) {
    const { data: createdCat, error: catErr } = await supabase
      .from("menu_categories")
      .insert({
        organization_id: ctx.organizationId,
        menu_id: menu.id,
        name: parsed.data.categoryName,
      })
      .select("id")
      .single();

    if (catErr || !createdCat) {
      return { ok: false, message: catErr?.message ?? "Failed to create category." };
    }
    category = createdCat;
  }

  const { error: itemErr } = await supabase.from("menu_items").insert({
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    category_id: category.id,
    name: parsed.data.name,
    description: parsed.data.description || null,
    image_url: parsed.data.imageUrl || null,
    base_price_minor_units: rupeesToPaise(parsed.data.priceRupees),
    tax_rate_basis_points: Math.round(parsed.data.gstPercent * 100),
    dietary_type: parsed.data.dietaryType,
    is_available: true,
  });

  if (itemErr) {
    return { ok: false, message: itemErr.message };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath("/dashboard");
  return { ok: true, message: `"${parsed.data.name}" added to your live menu.` };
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
