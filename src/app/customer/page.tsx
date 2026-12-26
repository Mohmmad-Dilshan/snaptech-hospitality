import { Suspense } from "react";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { hashQrToken } from "@/lib/qr/token";
import { isSupabaseConfigured } from "@/config/env";
import {
  CustomerMenuCart,
  type PublicMenuItem,
} from "@/components/customer/customer-menu-cart";

async function CustomerQrContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const rawToken = params.token?.trim();

  if (!rawToken) {
    return (
      <div className="glass-panel w-full max-w-lg rounded-3xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 font-bold text-primary">
          QR
        </div>
        <h2 className="mt-4 text-lg font-semibold text-foreground">
          Scan a table or room QR code
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Point your phone camera at the QR code on your table or room to browse the menu and order
          directly — no app install required.
        </p>
      </div>
    );
  }

  if (!isSupabaseConfigured()) {
    return (
      <div className="glass-panel w-full max-w-lg rounded-3xl p-7 text-center">
        <h2 className="text-base font-semibold text-foreground">Service temporarily unavailable</h2>
      </div>
    );
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = hashQrToken(rawToken);

  const { data: qr } = await admin
    .from("qr_codes")
    .select(
      "id, organization_id, outlet_id, label, resource_type, status, outlets(name), organizations(name)",
    )
    .eq("token_hash", tokenHash)
    .eq("status", "active")
    .maybeSingle();

  if (!qr) {
    return (
      <div className="glass-panel w-full max-w-lg rounded-3xl p-7 text-center">
        <h2 className="text-lg font-semibold text-foreground">Invalid or expired QR code</h2>
        <p className="mt-2 text-sm text-muted">
          Please ask the staff for an updated QR code for this table or room.
        </p>
      </div>
    );
  }

  const orgRel = qr.organizations as { name?: string } | { name?: string }[] | null | undefined;
  const outletRel = qr.outlets as { name?: string } | { name?: string }[] | null | undefined;
  const orgName = Array.isArray(orgRel) ? orgRel[0]?.name : orgRel?.name;
  const outletName = Array.isArray(outletRel) ? outletRel[0]?.name : outletRel?.name;

  const { data: rawItems } = await admin
    .from("menu_items")
    .select(
      "id, name, description, base_price_minor_units, dietary_type, image_url, menu_categories(name)",
    )
    .eq("organization_id", qr.organization_id)
    .eq("outlet_id", qr.outlet_id)
    .eq("is_available", true)
    .order("name", { ascending: true });

  const items: PublicMenuItem[] = (rawItems ?? []).map((item) => {
    const catRel = item.menu_categories as
      | { name?: string }
      | { name?: string }[]
      | null
      | undefined;
    const catName = Array.isArray(catRel)
      ? catRel[0]?.name ?? "Menu"
      : catRel?.name ?? "Menu";
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      categoryName: catName,
      basePriceMinorUnits: Number(item.base_price_minor_units),
      dietaryType: item.dietary_type,
      imageUrl: item.image_url,
    };
  });

  return (
    <div className="w-full max-w-2xl space-y-5">
      <div className="glass-panel rounded-3xl p-6">
        <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary">
          {qr.label}
        </span>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {orgName ?? "Digital Menu"}
        </h1>
        {outletName && <p className="text-sm text-muted">{outletName}</p>}
      </div>

      <CustomerMenuCart token={rawToken} items={items} />
    </div>
  );
}

export default function CustomerPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-4 py-8 sm:px-6">
        <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading menu...</div>}>
          <CustomerQrContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
