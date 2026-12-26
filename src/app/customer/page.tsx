import { Suspense } from "react";
import Link from "next/link";
import { MapPin, QrCode, UtensilsCrossed } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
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
      <div className="surface-panel w-full max-w-md rounded-3xl p-8 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <QrCode className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Scan your table or room QR
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Point your phone camera at the QR code placed on your table or hotel room to browse the
          live menu and order straight to the kitchen — no app download required.
        </p>
        <div className="pt-2">
          <Link href="/" className="btn-secondary !py-2 !text-xs">
            About {APP_CONFIG.brand}
          </Link>
        </div>
      </div>
    );
  }

  if (!isSupabaseConfigured()) {
    return (
      <div className="surface-panel w-full max-w-md rounded-3xl p-7 text-center">
        <h1 className="text-base font-bold text-foreground">Service temporarily unavailable</h1>
        <p className="mt-1 text-xs text-muted">Please try again in a moment.</p>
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
      <div className="surface-panel w-full max-w-md rounded-3xl p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <QrCode className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-foreground">Invalid or expired QR code</h1>
        <p className="text-sm text-muted">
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
    <div className="w-full max-w-xl space-y-4">
      {/* Venue Header Card */}
      <header className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
        <div className="bg-admin-bg px-5 py-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <UtensilsCrossed className="h-3 w-3" />
                {qr.label}
              </div>
              <h1 className="mt-2 truncate text-2xl font-extrabold tracking-tight">
                {orgName ?? "Digital Menu"}
              </h1>
              {outletName && (
                <p className="mt-1 flex items-center gap-1 text-xs text-white/65">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {outletName}
                </p>
              )}
            </div>
            <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/80">
              Live Menu
            </span>
          </div>
        </div>
        <div className="flex items-center justify-between px-5 py-2.5 text-[11px] font-medium text-muted bg-background/50">
          <span>{items.length} dishes available right now</span>
          <span>No login needed</span>
        </div>
      </header>

      <CustomerMenuCart token={rawToken} items={items} tableLabel={qr.label} />
    </div>
  );
}

export default function CustomerPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-4 py-6 sm:px-6 sm:py-8">
        <Suspense
          fallback={
            <div className="surface-panel w-full max-w-xl rounded-2xl p-6 text-center text-sm text-muted">
              Loading menu...
            </div>
          }
        >
          <CustomerQrContent searchParams={searchParams} />
        </Suspense>
      </main>
      <footer className="pb-6 text-center text-[11px] text-muted">
        Powered by <span className="font-semibold text-foreground">{APP_CONFIG.brand}</span>
      </footer>
    </div>
  );
}
