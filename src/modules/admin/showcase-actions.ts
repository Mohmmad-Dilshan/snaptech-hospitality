"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { calculateTaxMinorUnits } from "@/lib/money";
import { encryptQrToken, generateOpaqueQrToken, hashQrToken } from "@/lib/qr/token";
import { getVerifiedPlatformAdmin } from "@/modules/admin/actions";
import {
  SHOWCASE_VENUES,
  type ShowcaseDish,
  type ShowcaseVenue,
} from "@/modules/admin/showcase-data";
import { getQrEncryptionSecret } from "@/modules/qr/service";

export interface SeededCredential {
  name: string;
  businessType: string;
  planCode: string;
  email: string;
  password: string;
  sampleMenuPath: string | null;
  status: "created" | "already_exists" | "error";
  note?: string;
}

export interface ShowcaseSeedResult {
  ok: boolean;
  message: string;
  credentials: SeededCredential[];
}

function generateSecurePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  const buf = randomBytes(12);
  return Array.from(buf, (b) => chars[b % chars.length]).join("");
}

function revalidateAllAdminAndPublic(): void {
  revalidatePath("/admin");
  revalidatePath("/admin/organizations");
  revalidatePath("/admin/users");
  revalidatePath("/admin/audit-logs");
  revalidatePath("/customer");
}

async function ensureAuthUser(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  venue: ShowcaseVenue,
): Promise<{ userId: string; password: string } | { error: string }> {
  const password = generateSecurePassword();
  const created = await admin.auth.admin.createUser({
    email: venue.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: venue.ownerName },
  });

  if (created.data?.user?.id) {
    return { userId: created.data.user.id, password };
  }

  // Fallback if the email already exists in Auth
  const list = await admin.auth.admin.listUsers({ perPage: 200 });
  const existing = (list.data?.users ?? []).find(
    (u) => u.email?.toLowerCase() === venue.email.toLowerCase(),
  );
  if (!existing) {
    return { error: created.error?.message ?? "Could not create auth user." };
  }

  await admin.auth.admin.updateUserById(existing.id, {
    password,
    email_confirm: true,
    user_metadata: { full_name: venue.ownerName },
  });
  return { userId: existing.id, password };
}

async function insertVenueDishes(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  orgId: string,
  outletId: string,
  catMap: Map<string, string>,
  dishes: readonly ShowcaseDish[],
): Promise<Array<{ id: string; name: string; priceMinor: number; taxBps: number }>> {
  const created: Array<{ id: string; name: string; priceMinor: number; taxBps: number }> = [];
  for (const dish of dishes) {
    const categoryId = catMap.get(dish.category);
    if (!categoryId) continue;
    const baseMinor = dish.priceRupees * 100;
    const baseRow = {
      organization_id: orgId,
      outlet_id: outletId,
      category_id: categoryId,
      name: dish.name,
      description: dish.description,
      base_price_minor_units: baseMinor,
      tax_rate_basis_points: 500,
      dietary_type: dish.dietaryType,
      prep_time_minutes: dish.prepTimeMinutes,
      is_available: true,
      is_featured: Boolean(dish.isFeatured),
    };

    const full = await admin
      .from("menu_items")
      .insert({
        ...baseRow,
        compare_at_price_minor_units: dish.compareAtRupees ? dish.compareAtRupees * 100 : null,
        badge_label: dish.badgeLabel ?? null,
      })
      .select("id")
      .single();

    if (full.data?.id) {
      created.push({ id: full.data.id, name: dish.name, priceMinor: baseMinor, taxBps: 500 });
      continue;
    }

    const fallback = await admin.from("menu_items").insert(baseRow).select("id").single();
    if (fallback.data?.id) {
      created.push({ id: fallback.data.id, name: dish.name, priceMinor: baseMinor, taxBps: 500 });
    }
  }
  return created;
}

async function seedSingleOrders(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  orgId: string,
  outletId: string,
  venueSlug: string,
  tableIds: string[],
  items: Array<{ id: string; name: string; priceMinor: number; taxBps: number }>,
): Promise<string[]> {
  if (items.length < 2) return [];
  const specs = [
    { status: "pending", payment: "unpaid", guest: "Rahul Sharma", phone: "9876543210", picks: [items[0], items[1]] },
    { status: "preparing", payment: "unpaid", guest: "Priya Nair", phone: "9876543211", picks: [items[1], items[2] ?? items[0]] },
    { status: "completed", payment: "paid", guest: "Siddharth Jain", phone: "9876543212", picks: [items[0], items[3] ?? items[1]] },
  ];

  const orderIds: string[] = [];
  const codePrefix = venueSlug.slice(5, 8).toUpperCase();

  for (let idx = 0; idx < specs.length; idx++) {
    const spec = specs[idx];
    const lines = spec.picks.map((item) => {
      const tax = calculateTaxMinorUnits(item.priceMinor, item.taxBps);
      return { item, tax, total: item.priceMinor + tax };
    });
    const subtotal = lines.reduce((s, l) => s + l.item.priceMinor, 0);
    const taxTotal = lines.reduce((s, l) => s + l.tax, 0);

    const { data: order } = await admin
      .from("orders")
      .insert({
        organization_id: orgId,
        outlet_id: outletId,
        table_id: tableIds[idx % Math.max(1, tableIds.length)] ?? null,
        order_number: `ORD-${codePrefix}${101 + idx}`,
        idempotency_key: `seed-${venueSlug}-${idx + 1}`,
        order_source: "table_qr",
        status: spec.status,
        payment_status: spec.payment,
        subtotal_minor_units: subtotal,
        tax_minor_units: taxTotal,
        total_minor_units: subtotal + taxTotal,
        customer_notes: `Guest: ${spec.guest} (${spec.phone})`,
      })
      .select("id")
      .single();

    if (!order?.id) continue;
    orderIds.push(order.id);
    await admin.from("order_items").insert(
      lines.map((l) => ({
        organization_id: orgId,
        order_id: order.id,
        menu_item_id: l.item.id,
        item_name: l.item.name,
        unit_price_minor_units: l.item.priceMinor,
        quantity: 1,
        tax_rate_basis_points: l.item.taxBps,
        line_subtotal_minor_units: l.item.priceMinor,
        line_tax_minor_units: l.tax,
        line_total_minor_units: l.total,
      })),
    );
  }
  return orderIds;
}

async function seedSingleVenue(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  venue: ShowcaseVenue,
  qrSecret: string | null,
): Promise<SeededCredential> {
  const { data: existingOrg } = await admin
    .from("organizations")
    .select("id")
    .eq("slug", venue.slug)
    .maybeSingle();

  if (existingOrg) {
    return {
      name: venue.name,
      businessType: venue.businessType,
      planCode: venue.planCode,
      email: venue.email,
      password: "(already exists — reset in Users if needed)",
      sampleMenuPath: null,
      status: "already_exists",
      note: "Skipped duplicate",
    };
  }

  const userRes = await ensureAuthUser(admin, venue);
  if ("error" in userRes) {
    return {
      name: venue.name,
      businessType: venue.businessType,
      planCode: venue.planCode,
      email: venue.email,
      password: "",
      sampleMenuPath: null,
      status: "error",
      note: userRes.error,
    };
  }

  await admin.from("user_profiles").upsert(
    {
      id: userRes.userId,
      email: venue.email,
      full_name: venue.ownerName,
      phone: venue.phone,
      is_platform_admin: false,
    },
    { onConflict: "id" },
  );

  const orgInsert = await admin
    .from("organizations")
    .insert({
      name: venue.name,
      slug: venue.slug,
      business_type: venue.businessType,
      status: "active",
      plan_code: venue.planCode,
      created_by: userRes.userId,
    })
    .select("id")
    .single();

  if (!orgInsert.data?.id) {
    return {
      name: venue.name,
      businessType: venue.businessType,
      planCode: venue.planCode,
      email: venue.email,
      password: userRes.password,
      sampleMenuPath: null,
      status: "error",
      note: orgInsert.error?.message ?? "Org insert failed",
    };
  }
  const orgId = orgInsert.data.id;

  await admin.from("organization_members").insert({
    organization_id: orgId,
    user_id: userRes.userId,
    role_key: "owner",
    is_active: true,
  });

  await admin.from("business_profiles").insert({
    organization_id: orgId,
    business_email: venue.email,
    contact_phone: venue.phone,
    city: venue.city,
    state: venue.state,
    country: "IN",
    promo_banner_text: venue.promoBanner,
  });

  const { data: outlet } = await admin
    .from("outlets")
    .insert({
      organization_id: orgId,
      name: "Main Branch",
      code: "MAIN",
      city: venue.city,
      state: venue.state,
      phone: venue.phone,
      created_by: userRes.userId,
    })
    .select("id")
    .single();

  if (!outlet?.id) {
    return {
      name: venue.name,
      businessType: venue.businessType,
      planCode: venue.planCode,
      email: venue.email,
      password: userRes.password,
      sampleMenuPath: null,
      status: "error",
      note: "Outlet insert failed",
    };
  }
  const outletId = outlet.id;

  const { data: menu } = await admin
    .from("menus")
    .insert({
      organization_id: orgId,
      outlet_id: outletId,
      name: "Main Menu",
      created_by: userRes.userId,
    })
    .select("id")
    .single();

  const catMap = new Map<string, string>();
  if (menu?.id) {
    for (let i = 0; i < venue.categories.length; i++) {
      const catName = venue.categories[i];
      const { data: cat } = await admin
        .from("menu_categories")
        .insert({
          organization_id: orgId,
          menu_id: menu.id,
          name: catName,
          sort_order: i,
          is_active: true,
        })
        .select("id")
        .single();
      if (cat?.id) catMap.set(catName, cat.id);
    }
  }

  const seededDishes = await insertVenueDishes(admin, orgId, outletId, catMap, venue.dishes);

  const tableIds: string[] = [];
  let sampleMenuPath: string | null = null;
  for (let i = 0; i < venue.qrResources.length; i++) {
    const res = venue.qrResources[i];
    if (res.type === "table") {
      const { data: tbl } = await admin
        .from("dining_tables")
        .insert({
          organization_id: orgId,
          outlet_id: outletId,
          table_number: `T-${i + 1}`,
          label: res.label,
          capacity: 4,
          state: i === 0 ? "occupied" : "available",
        })
        .select("id")
        .single();
      if (tbl?.id) tableIds.push(tbl.id);
    }

    const rawToken = generateOpaqueQrToken(24);
    const tokenHash = hashQrToken(rawToken);
    const encryptedToken = qrSecret ? encryptQrToken(rawToken, qrSecret) : null;
    await admin.from("qr_codes").insert({
      organization_id: orgId,
      outlet_id: outletId,
      resource_type: res.type,
      label: res.label,
      token_hash: tokenHash,
      encrypted_token: encryptedToken,
      status: "active",
      created_by: userRes.userId,
    });
    if (!sampleMenuPath) {
      sampleMenuPath = `/customer?token=${encodeURIComponent(rawToken)}`;
    }
  }

  const orderIds = await seedSingleOrders(
    admin,
    orgId,
    outletId,
    venue.slug,
    tableIds,
    seededDishes,
  );

  for (let i = 0; i < venue.reviews.length; i++) {
    const rev = venue.reviews[i];
    await admin.from("feedback").insert({
      organization_id: orgId,
      outlet_id: outletId,
      order_id: orderIds[i] ?? null,
      rating: rev.rating,
      comment: rev.comment,
    });
  }

  return {
    name: venue.name,
    businessType: venue.businessType,
    planCode: venue.planCode,
    email: venue.email,
    password: userRes.password,
    sampleMenuPath,
    status: "created",
  };
}

export async function seedShowcaseDemosAction(): Promise<ShowcaseSeedResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) {
    return {
      ok: false,
      message: "Forbidden: Platform Admin access (and 2FA if enrolled) required.",
      credentials: [],
    };
  }

  const admin = createSupabaseAdminClient();
  const qrSecret = getQrEncryptionSecret();
  const credentials: SeededCredential[] = [];

  for (const venue of SHOWCASE_VENUES) {
    const result = await seedSingleVenue(admin, venue, qrSecret);
    credentials.push(result);
  }

  const createdCount = credentials.filter((c) => c.status === "created").length;
  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "showcase_demos.seeded",
    entity_type: "organization",
    metadata: { created_count: createdCount, actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidateAllAdminAndPublic();
  return {
    ok: true,
    message:
      createdCount > 0
        ? `Created ${createdCount} full demo businesses with menus, QRs, orders & reviews! Save the passwords below.`
        : "All 6 category demo businesses already exist.",
    credentials,
  };
}

export async function removeShowcaseDemosAction(): Promise<{
  ok: boolean;
  message: string;
}> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) {
    return {
      ok: false,
      message: "Forbidden: Platform Admin access (and 2FA if enrolled) required.",
    };
  }

  const admin = createSupabaseAdminClient();
  const demoSlugs = SHOWCASE_VENUES.map((v) => v.slug);
  const demoEmails = SHOWCASE_VENUES.map((v) => v.email.toLowerCase());

  const { error: orgErr } = await admin
    .from("organizations")
    .delete()
    .in("slug", demoSlugs);

  if (orgErr) {
    return { ok: false, message: orgErr.message };
  }

  const { data: usersList } = await admin.auth.admin.listUsers({ perPage: 200 });
  const demoUsers = (usersList?.users ?? []).filter(
    (u) => u.email && demoEmails.includes(u.email.toLowerCase()),
  );
  await Promise.all(demoUsers.map((u) => admin.auth.admin.deleteUser(u.id)));

  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "showcase_demos.removed",
    entity_type: "organization",
    metadata: {
      removed_users: demoUsers.length,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  revalidateAllAdminAndPublic();
  return {
    ok: true,
    message: `Removed showcase demo businesses and ${demoUsers.length} demo accounts cleanly.`,
  };
}
