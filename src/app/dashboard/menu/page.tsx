import { Suspense } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  MenuBuilder,
  type LiveMenuItemRow,
} from "@/components/dashboard/menu-builder";
import { MenuBannerSettings } from "@/components/dashboard/menu-banner-settings";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

type RawMenuRow = {
  id: string;
  name: string;
  description?: string | null;
  base_price_minor_units: number | string;
  compare_at_price_minor_units?: number | string | null;
  dietary_type: string;
  tax_rate_basis_points: number;
  prep_time_minutes?: number | null;
  badge_label?: string | null;
  is_featured?: boolean | null;
  image_url: string | null;
  is_available: boolean;
  menu_categories?: { name?: string } | { name?: string }[] | null;
};

async function MenuLiveContent() {
  const ctx = await getAuthenticatedContext();

  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Workspace required</h2>
        <p className="text-sm text-muted">
          Sign in and complete onboarding to create and manage your live outlet menu.
        </p>
        <div className="flex justify-center gap-3 pt-1">
          <Link href="/login" className="btn-primary !py-2 !text-xs">
            Sign in
          </Link>
          <Link href="/onboarding" className="btn-secondary !py-2 !text-xs">
            Onboarding
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const [fullQuery, brandingQuery] = await Promise.all([
    supabase
      .from("menu_items")
      .select(
        "id, name, description, base_price_minor_units, compare_at_price_minor_units, dietary_type, tax_rate_basis_points, prep_time_minutes, badge_label, is_featured, image_url, is_available, menu_categories(name)",
      )
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("business_profiles")
      .select(
        "banner_url, logo_url, promo_banner_text, instagram_url, whatsapp_number, maps_url, facebook_url",
      )
      .eq("organization_id", ctx.organizationId)
      .maybeSingle(),
  ]);

  let rawRows: RawMenuRow[] = (fullQuery.data ?? []) as RawMenuRow[];

  // Graceful fallback if migration 0009 has not been executed on the database yet
  if (fullQuery.error) {
    const fallbackQuery = await supabase
      .from("menu_items")
      .select(
        "id, name, description, base_price_minor_units, dietary_type, tax_rate_basis_points, prep_time_minutes, is_featured, image_url, is_available, menu_categories(name)",
      )
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false });
    rawRows = (fallbackQuery.data ?? []) as RawMenuRow[];
  }

  const branding = brandingQuery.error ? null : brandingQuery.data;

  const items: LiveMenuItemRow[] = rawRows.map((row) => {
    const catRel = row.menu_categories;
    const catName = Array.isArray(catRel)
      ? catRel[0]?.name ?? "General"
      : catRel?.name ?? "General";
    return {
      id: row.id,
      name: row.name,
      description: row.description ?? null,
      categoryName: catName,
      basePriceMinorUnits: Number(row.base_price_minor_units),
      compareAtPriceMinorUnits:
        row.compare_at_price_minor_units != null
          ? Number(row.compare_at_price_minor_units)
          : null,
      dietaryType: row.dietary_type,
      taxRateBasisPoints: row.tax_rate_basis_points,
      prepTimeMinutes: Number(row.prep_time_minutes ?? 10),
      badgeLabel: row.badge_label ?? null,
      isFeatured: Boolean(row.is_featured),
      imageUrl: row.image_url,
      isAvailable: row.is_available,
    };
  });

  return (
    <div className="space-y-6">
      <MenuBannerSettings
        businessName={ctx.organizationName ?? "Your Venue"}
        outletName={ctx.outletName}
        initialBannerUrl={branding?.banner_url ?? null}
        initialLogoUrl={branding?.logo_url ?? null}
        initialPromoText={branding?.promo_banner_text ?? null}
        initialInstagramUrl={branding?.instagram_url ?? null}
        initialWhatsappNumber={branding?.whatsapp_number ?? null}
        initialMapsUrl={branding?.maps_url ?? null}
        initialFacebookUrl={branding?.facebook_url ?? null}
      />
      <MenuBuilder items={items} />
    </div>
  );
}

export default function MenuPage() {
  return (
    <DashboardShell
      sectionLabel="Catalog"
      title="Menu Builder"
      subtitle="Upload dish photos, set offer / cut prices, badges, and edit items live."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/menu"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading menu...
          </div>
        }
      >
        <MenuLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
