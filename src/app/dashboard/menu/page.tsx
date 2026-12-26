import { Suspense } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  MenuBuilder,
  type LiveMenuItemRow,
} from "@/components/dashboard/menu-builder";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

async function MenuLiveContent() {
  const ctx = await getAuthenticatedContext();

  if (!ctx?.organizationId) {
    return (
      <div className="glass-panel rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-foreground">Workspace required</h2>
        <p className="text-sm text-muted">
          Sign in and complete onboarding to create and manage your live outlet menu.
        </p>
        <div className="flex gap-3">
          <Link href="/login" className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white">
            Sign in
          </Link>
          <Link href="/onboarding" className="rounded-full border border-border bg-white/80 px-4 py-2 text-xs font-medium text-foreground">
            Onboarding
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("menu_items")
    .select(
      "id, name, base_price_minor_units, dietary_type, tax_rate_basis_points, image_url, is_available, menu_categories(name)",
    )
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false });

  const items: LiveMenuItemRow[] = (data ?? []).map((row) => {
    const catRel = row.menu_categories as
      | { name?: string }
      | { name?: string }[]
      | null
      | undefined;
    const catName = Array.isArray(catRel)
      ? catRel[0]?.name ?? "General"
      : catRel?.name ?? "General";
    return {
      id: row.id,
      name: row.name,
      categoryName: catName,
      basePriceMinorUnits: Number(row.base_price_minor_units),
      dietaryType: row.dietary_type,
      taxRateBasisPoints: row.tax_rate_basis_points,
      imageUrl: row.image_url,
      isAvailable: row.is_available,
    };
  });

  return <MenuBuilder items={items} />;
}

export default function MenuPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Menu Builder"
      subtitle="Add dishes, photos, integer-paise prices, GST rates, and live availability."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/menu"
    >
      <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading menu...</div>}>
        <MenuLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
