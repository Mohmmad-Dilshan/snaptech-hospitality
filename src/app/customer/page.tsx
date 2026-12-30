import { Suspense } from "react";
import Link from "next/link";
import { MapPin, QrCode, Sparkles, Tag, UtensilsCrossed } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { decryptQrToken, hashQrToken } from "@/lib/qr/token";
import { getQrEncryptionSecret } from "@/modules/qr/service";
import { isSupabaseConfigured } from "@/config/env";
import { buildOptimizedCloudinaryUrl } from "@/lib/storage/cloudinary-url";
import { computeDiscountInfo } from "@/modules/menu/offers";
import {
  CustomerMenuCart,
  type PublicMenuItem,
} from "@/components/customer/customer-menu-cart";
import { VenueSocialIcons } from "@/components/customer/venue-social-icons";
import { GoogleReviewBanner } from "@/components/customer/google-review-banner";
import { ShareMenuButton } from "@/components/customer/share-menu-button";
import { resolveVenueSocialLinks } from "@/lib/social/links";
import { isSafeGoogleReviewUrl } from "@/modules/reviews/templates";
import {
  DEFAULT_LOYALTY_CONFIG,
  resolveMainMenuOrderMode,
  type LoyaltyConfig,
} from "@/modules/crm/loyalty";
import {
  DEFAULT_WATER_SERVICE_CONFIG,
  clampWaterBottlePriceMinorUnits,
  resolveWaterServiceMode,
  type WaterServiceConfig,
} from "@/modules/orders/water-service";

function resolveWaterConfig(
  error: unknown,
  row: {
    water_service_mode?: string | null;
    water_bottle_price_minor_units?: number | null;
    water_bottle_label?: string | null;
  } | null,
): WaterServiceConfig {
  if (error || !row) return DEFAULT_WATER_SERVICE_CONFIG;
  return {
    mode: resolveWaterServiceMode(row.water_service_mode),
    bottlePriceMinorUnits: clampWaterBottlePriceMinorUnits(
      row.water_bottle_price_minor_units,
    ),
    bottleLabel:
      row.water_bottle_label?.trim() || DEFAULT_WATER_SERVICE_CONFIG.bottleLabel,
  };
}

type RawCustomerMenuRow = {
  id: string;
  name: string;
  description?: string | null;
  base_price_minor_units: number | string;
  compare_at_price_minor_units?: number | string | null;
  tax_rate_basis_points?: number | null;
  dietary_type: string;
  prep_time_minutes?: number | null;
  badge_label?: string | null;
  is_featured?: boolean | null;
  image_url: string | null;
  menu_categories?:
    | { name?: string; sort_order?: number | null; is_active?: boolean | null }
    | { name?: string; sort_order?: number | null; is_active?: boolean | null }[]
    | null;
};

function resolveOrderAndLoyalty(
  resourceType: string,
  row: {
    main_menu_order_mode?: string | null;
    loyalty_enabled?: boolean | null;
    loyalty_target_orders?: number | null;
    loyalty_reward_label?: string | null;
  } | null,
): {
  orderingMode: "dine_in" | "takeaway" | "view_only";
  loyaltyConfig: LoyaltyConfig;
} {
  const orderingMode =
    resourceType === "menu"
      ? resolveMainMenuOrderMode(row?.main_menu_order_mode)
      : "dine_in";
  return {
    orderingMode,
    loyaltyConfig: {
      enabled: Boolean(row?.loyalty_enabled),
      targetOrders: Number(
        row?.loyalty_target_orders ?? DEFAULT_LOYALTY_CONFIG.targetOrders,
      ),
      rewardLabel:
        row?.loyalty_reward_label?.trim() || DEFAULT_LOYALTY_CONFIG.rewardLabel,
    },
  };
}

function resolveVenueBranding(
  branding: {
    banner_url?: string | null;
    logo_url?: string | null;
    promo_banner_text?: string | null;
    instagram_url?: string | null;
    whatsapp_number?: string | null;
    maps_url?: string | null;
    facebook_url?: string | null;
  } | null,
) {
  const bannerUrl = branding?.banner_url
    ? buildOptimizedCloudinaryUrl(branding.banner_url)
    : null;
  const logoUrl = branding?.logo_url
    ? buildOptimizedCloudinaryUrl(branding.logo_url)
    : null;
  const promoText = branding?.promo_banner_text?.trim() || null;
  const socialLinks = {
    instagramUrl: branding?.instagram_url ?? null,
    whatsappNumber: branding?.whatsapp_number ?? null,
    mapsUrl: branding?.maps_url ?? null,
    facebookUrl: branding?.facebook_url ?? null,
  };
  const hasSocialLinks = resolveVenueSocialLinks(socialLinks).length > 0;
  const safeGoogleReviewUrl = isSafeGoogleReviewUrl(socialLinks.mapsUrl)
    ? socialLinks.mapsUrl!.trim()
    : null;
  return {
    bannerUrl,
    logoUrl,
    promoText,
    socialLinks,
    hasSocialLinks,
    safeGoogleReviewUrl,
  };
}

async function resolveSafeMenuSharePath(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  organizationId: string,
  outletId: string,
  resourceType: string,
  rawToken: string,
): Promise<string | null> {
  if (resourceType === "menu") {
    return `/customer?token=${encodeURIComponent(rawToken)}`;
  }
  const secret = getQrEncryptionSecret();
  if (!secret) return null;

  const { data, error } = await admin
    .from("qr_codes")
    .select("encrypted_token")
    .eq("organization_id", organizationId)
    .eq("outlet_id", outletId)
    .eq("resource_type", "menu")
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data?.encrypted_token) return null;
  const decrypted = decryptQrToken(data.encrypted_token, secret);
  return decrypted ? `/customer?token=${encodeURIComponent(decrypted)}` : null;
}

async function CustomerQrContent({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ token?: string }>;
}>) {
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
          live menu, see today&apos;s offers, and order straight to the kitchen — no app required.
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

  const fullQuery = await admin
    .from("menu_items")
    .select(
      "id, name, description, base_price_minor_units, compare_at_price_minor_units, tax_rate_basis_points, dietary_type, prep_time_minutes, badge_label, is_featured, image_url, menu_categories(name, sort_order, is_active)",
    )
    .eq("organization_id", qr.organization_id)
    .eq("outlet_id", qr.outlet_id)
    .eq("is_available", true)
    .order("name", { ascending: true });

  let rawItems: RawCustomerMenuRow[] = (fullQuery.data ?? []) as RawCustomerMenuRow[];

  // Graceful fallback if migration 0009 has not been run on Supabase yet
  if (fullQuery.error) {
    const fallbackQuery = await admin
      .from("menu_items")
      .select(
        "id, name, description, base_price_minor_units, tax_rate_basis_points, dietary_type, prep_time_minutes, is_featured, image_url, menu_categories(name, sort_order, is_active)",
      )
      .eq("organization_id", qr.organization_id)
      .eq("outlet_id", qr.outlet_id)
      .eq("is_available", true)
      .order("name", { ascending: true });
    rawItems = (fallbackQuery.data ?? []) as RawCustomerMenuRow[];
  }

  const items: PublicMenuItem[] = rawItems
    .filter((item) => {
      const catRel = Array.isArray(item.menu_categories)
        ? item.menu_categories[0]
        : item.menu_categories;
      return catRel?.is_active !== false;
    })
    .map((item) => {
      const catRel = Array.isArray(item.menu_categories)
        ? item.menu_categories[0]
        : item.menu_categories;
      return {
        id: item.id,
        name: item.name,
        description: item.description ?? null,
        categoryName: catRel?.name ?? "Menu",
        categorySortOrder: Number(catRel?.sort_order ?? 0),
        basePriceMinorUnits: Number(item.base_price_minor_units),
        compareAtPriceMinorUnits:
          item.compare_at_price_minor_units != null
            ? Number(item.compare_at_price_minor_units)
            : null,
        taxRateBasisPoints: Number(item.tax_rate_basis_points ?? 500),
        dietaryType: item.dietary_type,
        prepTimeMinutes: Number(item.prep_time_minutes ?? 10),
        badgeLabel: item.badge_label ?? null,
        isFeatured: Boolean(item.is_featured),
        imageUrl: item.image_url,
      };
    });

  const offerCount = items.filter(
    (item) => computeDiscountInfo(item.basePriceMinorUnits, item.compareAtPriceMinorUnits).hasDiscount,
  ).length;
  const showQuickService =
    qr.resource_type === "table" ||
    qr.resource_type === "room" ||
    qr.resource_type === "reception";

  const [
    flagRes,
    orgPayRes,
    cfgRes,
    brandingRes,
    loyaltyRes,
    pinRes,
    waterRes,
    safeSharePath,
  ] = await Promise.all([
    admin
      .from("platform_feature_flags")
      .select("is_enabled")
      .eq("key", "online_payments")
      .maybeSingle(),
    admin
      .from("organizations")
      .select("online_payments_enabled")
      .eq("id", qr.organization_id)
      .maybeSingle(),
    admin
      .from("organization_payment_configs")
      .select("is_configured")
      .eq("organization_id", qr.organization_id)
      .maybeSingle(),
    admin
      .from("business_profiles")
      .select(
        "banner_url, logo_url, promo_banner_text, instagram_url, whatsapp_number, maps_url, facebook_url",
      )
      .eq("organization_id", qr.organization_id)
      .maybeSingle(),
    admin
      .from("business_profiles")
      .select(
        "main_menu_order_mode, loyalty_enabled, loyalty_target_orders, loyalty_reward_label",
      )
      .eq("organization_id", qr.organization_id)
      .maybeSingle(),
    admin
      .from("business_profiles")
      .select("table_pin_enabled, table_pin_code")
      .eq("organization_id", qr.organization_id)
      .maybeSingle(),
    admin
      .from("business_profiles")
      .select("water_service_mode, water_bottle_price_minor_units, water_bottle_label")
      .eq("organization_id", qr.organization_id)
      .maybeSingle(),
    resolveSafeMenuSharePath(
      admin,
      qr.organization_id,
      qr.outlet_id,
      qr.resource_type,
      rawToken,
    ),
  ]);
  const onlinePaymentsEnabled = Boolean(
    flagRes.data?.is_enabled &&
      orgPayRes.data?.online_payments_enabled &&
      !cfgRes.error &&
      cfgRes.data?.is_configured,
  );

  const loyaltyRow = loyaltyRes.error ? null : loyaltyRes.data;
  const { orderingMode, loyaltyConfig } = resolveOrderAndLoyalty(
    qr.resource_type,
    loyaltyRow,
  );
  const waterConfig = resolveWaterConfig(waterRes.error, waterRes.data);
  const tablePinRequired = Boolean(
    orderingMode === "dine_in" &&
      !pinRes.error &&
      pinRes.data?.table_pin_enabled &&
      pinRes.data?.table_pin_code,
  );

  const {
    bannerUrl,
    logoUrl,
    promoText,
    socialLinks,
    hasSocialLinks,
    safeGoogleReviewUrl,
  } = resolveVenueBranding(brandingRes.error ? null : brandingRes.data);
  const venueDisplayName = orgName ?? "our venue";

  return (
    <div className="w-full max-w-xl space-y-4">
      <header className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
        <div
          className={`relative flex flex-col justify-end overflow-hidden bg-gradient-to-br from-[#0b2545] via-[#0d3268] to-[#0a192f] px-5 text-white ${
            bannerUrl ? "min-h-44 pb-5 pt-16 sm:min-h-52" : "pb-5 pt-14"
          }`}
        >
          {bannerUrl && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerUrl}
                alt={`${orgName ?? "Venue"} cover banner`}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15" />
            </>
          )}

          {safeSharePath && (
            <ShareMenuButton
              venueName={venueDisplayName}
              sharePath={safeSharePath}
            />
          )}

          <span className="absolute right-3.5 top-3.5 z-10 shrink-0 rounded-full border border-white/25 bg-black/35 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/95 backdrop-blur-xs">
            Live Menu
          </span>

          <div className="relative z-10 flex items-end gap-3">
            {logoUrl && (
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-white/85 bg-white shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt={`${orgName ?? "Venue"} logo`}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="break-words text-2xl font-extrabold leading-tight tracking-tight drop-shadow-xs">
                {orgName ?? "Digital Menu"}
              </h1>
              {outletName && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-white/85">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{outletName}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {promoText && (
          <div className="flex items-center gap-2 border-b border-primary/15 bg-primary-soft px-5 py-2.5 text-xs font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>{promoText}</span>
          </div>
        )}

        <div className="space-y-2.5 bg-background/50 px-5 py-3 text-[11px] font-medium text-muted">
          <div className="flex flex-wrap items-center gap-2">
            <span>{items.length} dishes available</span>
            {offerCount > 0 && (
              <span className="inline-flex items-center gap-1 font-bold text-success">
                <Tag className="h-3 w-3" />
                {offerCount} {offerCount === 1 ? "offer" : "offers"} live today
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              {hasSocialLinks ? (
                <VenueSocialIcons links={socialLinks} size="sm" />
              ) : (
                <span className="text-[11px] text-muted">No login needed</span>
              )}
            </div>
            <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs">
              <UtensilsCrossed className="h-3 w-3 shrink-0" />
              <span>{qr.label}</span>
            </div>
          </div>
        </div>
      </header>

      {safeGoogleReviewUrl && (
        <GoogleReviewBanner
          token={rawToken}
          venueName={venueDisplayName}
          reviewUrl={safeGoogleReviewUrl}
        />
      )}

      <CustomerMenuCart
        token={rawToken}
        items={items}
        tableLabel={qr.label}
        venueName={venueDisplayName}
        googleReviewUrl={safeGoogleReviewUrl}
        showQuickService={showQuickService}
        onlinePaymentsEnabled={onlinePaymentsEnabled}
        orderingMode={orderingMode}
        loyaltyConfig={loyaltyConfig}
        waterConfig={waterConfig}
        tablePinRequired={tablePinRequired}
      />
    </div>
  );
}

export default function CustomerPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ token?: string }>;
}>) {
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
        Powered by{" "}
        <a
          href="https://snaptech.digital"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-foreground underline-offset-2 transition-colors hover:text-primary hover:underline"
        >
          {APP_CONFIG.brand}
        </a>
      </footer>
    </div>
  );
}
