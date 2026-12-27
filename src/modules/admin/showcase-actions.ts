"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { calculateTaxMinorUnits } from "@/lib/money";
import {
  decryptQrToken,
  encryptQrToken,
  generateOpaqueQrToken,
  hashQrToken,
} from "@/lib/qr/token";
import { resolveLiveOriginFromHeaders } from "@/lib/url/request-origin";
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
  logoFile: string;
  bannerFile: string;
  sampleMenuPath: string | null;
  qrDataUrl: string | null;
  status: "created" | "synced" | "already_exists" | "error";
  note?: string;
}

export interface ShowcaseSeedResult {
  ok: boolean;
  message: string;
  credentials: SeededCredential[];
}

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;
type SeededDishRef = { id: string; name: string; priceMinor: number; taxBps: number };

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

function makeVenueStatus(
  venue: ShowcaseVenue,
  status: SeededCredential["status"],
  password: string,
  sampleMenuPath: string | null = null,
  qrDataUrl: string | null = null,
  note?: string,
): SeededCredential {
  return {
    name: venue.name,
    businessType: venue.businessType,
    planCode: venue.planCode,
    email: venue.email,
    password,
    logoFile: venue.logoFile,
    bannerFile: venue.bannerFile,
    sampleMenuPath,
    qrDataUrl,
    status,
    note,
  };
}

async function renderQrDataUrl(scanUrl: string): Promise<string | null> {
  try {
    return await QRCode.toDataURL(scanUrl, {
      width: 420,
      margin: 2,
      color: { dark: "#0b1526", light: "#ffffff" },
    });
  } catch {
    return null;
  }
}

async function upsertFullBusinessProfile(
  admin: AdminClient,
  orgId: string,
  venue: ShowcaseVenue,
  origin: string,
): Promise<void> {
  const baseFields = {
    organization_id: orgId,
    business_email: venue.email,
    contact_phone: venue.phone,
    address_line_1: venue.address,
    city: venue.city,
    state: venue.state,
    postal_code: venue.postalCode,
    country: "IN",
    gstin: venue.gstin,
    logo_url: `${origin}${venue.logoFile}`,
  };

  const fullRes = await admin.from("business_profiles").upsert(
    {
      ...baseFields,
      banner_url: `${origin}${venue.bannerFile}`,
      promo_banner_text: venue.promoBanner,
      instagram_url: venue.instagramUrl,
      whatsapp_number: venue.whatsappNumber,
      maps_url: venue.mapsUrl,
      facebook_url: venue.facebookUrl,
    },
    { onConflict: "organization_id" },
  );

  if (fullRes.error) {
    await admin.from("business_profiles").upsert(baseFields, { onConflict: "organization_id" });
  }
}

async function ensureAuthUser(
  admin: AdminClient,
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

async function seedVenueCategories(
  admin: AdminClient,
  orgId: string,
  outletId: string,
  userId: string,
  categoryNames: readonly string[],
): Promise<Map<string, string>> {
  const catMap = new Map<string, string>();
  const { data: menu } = await admin
    .from("menus")
    .insert({ organization_id: orgId, outlet_id: outletId, name: "Main Menu", created_by: userId })
    .select("id")
    .single();

  if (!menu?.id) return catMap;

  for (let i = 0; i < categoryNames.length; i++) {
    const catName = categoryNames[i];
    const { data: cat } = await admin
      .from("menu_categories")
      .insert({ organization_id: orgId, menu_id: menu.id, name: catName, sort_order: i, is_active: true })
      .select("id")
      .single();
    if (cat?.id) catMap.set(catName, cat.id);
  }
  return catMap;
}

async function insertVenueDishes(
  admin: AdminClient,
  orgId: string,
  outletId: string,
  catMap: Map<string, string>,
  dishes: readonly ShowcaseDish[],
): Promise<SeededDishRef[]> {
  const created: SeededDishRef[] = [];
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
      image_url: dish.imageUrl,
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

    const row = full.data ?? (await admin.from("menu_items").insert(baseRow).select("id").single()).data;
    if (row?.id) {
      created.push({ id: row.id, name: dish.name, priceMinor: baseMinor, taxBps: 500 });
    }
  }
  return created;
}

async function seedVenueTablesAndQrs(
  admin: AdminClient,
  orgId: string,
  outletId: string,
  userId: string,
  resources: ShowcaseVenue["qrResources"],
  qrSecret: string | null,
  origin: string,
): Promise<{ tableIds: string[]; sampleMenuPath: string | null; qrDataUrl: string | null }> {
  const tableIds: string[] = [];
  let sampleMenuPath: string | null = null;
  let qrDataUrl: string | null = null;

  for (let i = 0; i < resources.length; i++) {
    const res = resources[i];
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
    await admin.from("qr_codes").insert({
      organization_id: orgId,
      outlet_id: outletId,
      resource_type: res.type,
      label: res.label,
      token_hash: hashQrToken(rawToken),
      encrypted_token: qrSecret ? encryptQrToken(rawToken, qrSecret) : null,
      status: "active",
      created_by: userId,
    });
    if (!sampleMenuPath) {
      sampleMenuPath = `/customer?token=${encodeURIComponent(rawToken)}`;
      qrDataUrl = await renderQrDataUrl(`${origin}${sampleMenuPath}`);
    }
  }

  return { tableIds, sampleMenuPath, qrDataUrl };
}

async function resolveExistingVenueQr(
  admin: AdminClient,
  orgId: string,
  venue: ShowcaseVenue,
  qrSecret: string | null,
  origin: string,
): Promise<{ sampleMenuPath: string | null; qrDataUrl: string | null }> {
  if (qrSecret) {
    const { data: qrs } = await admin
      .from("qr_codes")
      .select("encrypted_token")
      .eq("organization_id", orgId)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(5);

    for (const row of qrs ?? []) {
      const enc = row.encrypted_token as string | null;
      const decrypted = enc ? decryptQrToken(enc, qrSecret) : null;
      if (decrypted) {
        const path = `/customer?token=${encodeURIComponent(decrypted)}`;
        return { sampleMenuPath: path, qrDataUrl: await renderQrDataUrl(`${origin}${path}`) };
      }
    }
  }

  // Fallback: create a fresh scannable QR if none could be decrypted
  const { data: outlet } = await admin
    .from("outlets")
    .select("id")
    .eq("organization_id", orgId)
    .limit(1)
    .maybeSingle();

  if (!outlet?.id) return { sampleMenuPath: null, qrDataUrl: null };
  const rawToken = generateOpaqueQrToken(24);
  await admin.from("qr_codes").insert({
    organization_id: orgId,
    outlet_id: outlet.id,
    resource_type: "menu",
    label: "Demo Menu QR",
    token_hash: hashQrToken(rawToken),
    encrypted_token: qrSecret ? encryptQrToken(rawToken, qrSecret) : null,
    status: "active",
  });
  const path = `/customer?token=${encodeURIComponent(rawToken)}`;
  return { sampleMenuPath: path, qrDataUrl: await renderQrDataUrl(`${origin}${path}`) };
}

async function syncSingleExistingVenue(
  admin: AdminClient,
  orgId: string,
  venue: ShowcaseVenue,
  qrSecret: string | null,
  origin: string,
): Promise<SeededCredential> {
  await upsertFullBusinessProfile(admin, orgId, venue, origin);

  await Promise.all(
    venue.dishes.map((dish) =>
      admin
        .from("menu_items")
        .update({ image_url: dish.imageUrl, description: dish.description })
        .eq("organization_id", orgId)
        .eq("name", dish.name),
    ),
  );

  const { sampleMenuPath, qrDataUrl } = await resolveExistingVenueQr(
    admin,
    orgId,
    venue,
    qrSecret,
    origin,
  );
  return makeVenueStatus(venue, "synced", "(keep existing)", sampleMenuPath, qrDataUrl, "Photos, profile & QR synced");
}

async function seedSingleOrders(
  admin: AdminClient,
  orgId: string,
  outletId: string,
  venueSlug: string,
  tableIds: string[],
  items: SeededDishRef[],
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
  admin: AdminClient,
  venue: ShowcaseVenue,
  qrSecret: string | null,
  origin: string,
): Promise<SeededCredential> {
  const { data: existingOrg } = await admin
    .from("organizations")
    .select("id")
    .eq("slug", venue.slug)
    .maybeSingle();

  if (existingOrg) {
    return syncSingleExistingVenue(admin, existingOrg.id, venue, qrSecret, origin);
  }

  const userRes = await ensureAuthUser(admin, venue);
  if ("error" in userRes) {
    return makeVenueStatus(venue, "error", "", null, null, userRes.error);
  }

  await admin.from("user_profiles").upsert(
    { id: userRes.userId, email: venue.email, full_name: venue.ownerName, phone: venue.phone, is_platform_admin: false },
    { onConflict: "id" },
  );

  const orgInsert = await admin
    .from("organizations")
    .insert({ name: venue.name, slug: venue.slug, business_type: venue.businessType, status: "active", plan_code: venue.planCode, created_by: userRes.userId })
    .select("id")
    .single();

  if (!orgInsert.data?.id) {
    return makeVenueStatus(venue, "error", userRes.password, null, null, orgInsert.error?.message ?? "Org insert failed");
  }
  const orgId = orgInsert.data.id;

  await admin.from("organization_members").insert({ organization_id: orgId, user_id: userRes.userId, role_key: "owner", is_active: true });
  await upsertFullBusinessProfile(admin, orgId, venue, origin);

  const { data: outlet } = await admin
    .from("outlets")
    .insert({ organization_id: orgId, name: "Main Branch", code: "MAIN", address: venue.address, city: venue.city, state: venue.state, phone: venue.phone, created_by: userRes.userId })
    .select("id")
    .single();

  if (!outlet?.id) {
    return makeVenueStatus(venue, "error", userRes.password, null, null, "Outlet insert failed");
  }

  const catMap = await seedVenueCategories(admin, orgId, outlet.id, userRes.userId, venue.categories);
  const seededDishes = await insertVenueDishes(admin, orgId, outlet.id, catMap, venue.dishes);
  const { tableIds, sampleMenuPath, qrDataUrl } = await seedVenueTablesAndQrs(
    admin,
    orgId,
    outlet.id,
    userRes.userId,
    venue.qrResources,
    qrSecret,
    origin,
  );
  const orderIds = await seedSingleOrders(admin, orgId, outlet.id, venue.slug, tableIds, seededDishes);

  await Promise.all(
    venue.reviews.map((rev, i) =>
      admin.from("feedback").insert({
        organization_id: orgId,
        outlet_id: outlet.id,
        order_id: orderIds[i] ?? null,
        rating: rev.rating,
        comment: rev.comment,
      }),
    ),
  );

  return makeVenueStatus(venue, "created", userRes.password, sampleMenuPath, qrDataUrl);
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
  const origin = resolveLiveOriginFromHeaders(await headers());
  const credentials: SeededCredential[] = [];

  for (const venue of SHOWCASE_VENUES) {
    credentials.push(await seedSingleVenue(admin, venue, qrSecret, origin));
  }

  const createdCount = credentials.filter((c) => c.status === "created").length;
  const syncedCount = credentials.filter((c) => c.status === "synced").length;
  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "showcase_demos.seeded",
    entity_type: "organization",
    metadata: { created_count: createdCount, synced_count: syncedCount, actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidateAllAdminAndPublic();
  return {
    ok: true,
    message:
      createdCount > 0
        ? `Created ${createdCount} new & synced ${syncedCount} existing demos with full logos, banners, dish photos & live QRs!`
        : `All ${syncedCount} demo businesses updated with 100% logos, banners, socials, dish photos & scannable QRs!`,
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
  const demoEmails = new Set(SHOWCASE_VENUES.map((v) => v.email.toLowerCase()));

  const { error: orgErr } = await admin
    .from("organizations")
    .delete()
    .in("slug", demoSlugs);

  if (orgErr) {
    return { ok: false, message: orgErr.message };
  }

  const { data: usersList } = await admin.auth.admin.listUsers({ perPage: 200 });
  const demoUsers = (usersList?.users ?? []).filter(
    (u) => u.email && demoEmails.has(u.email.toLowerCase()),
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
