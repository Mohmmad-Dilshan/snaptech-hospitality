import { Suspense } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  CrmGuestsView,
  type FeedbackEntryRow,
} from "@/components/dashboard/crm-guests-view";
import { LoyaltyBioSettingsCard } from "@/components/dashboard/loyalty-bio-settings-card";
import { OrderSecurityCard } from "@/components/dashboard/order-security-card";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { buildCleanMenuPath } from "@/lib/url/menu-slug";
import { resolveLiveOriginFromHeaders } from "@/lib/url/request-origin";
import { getAuthenticatedContext } from "@/modules/auth/session";
import {
  DEFAULT_LOYALTY_CONFIG,
  resolveMainMenuOrderMode,
  type LoyaltyConfig,
} from "@/modules/crm/loyalty";
import { buildGuestDirectory } from "@/modules/crm/parse-guests";
import {
  DEFAULT_ORDER_RATE_LIMIT_PER_MIN,
  clampOrderRateLimit,
  normalizeTablePin,
  type OrderSecurityConfig,
} from "@/modules/orders/security";

async function CrmLiveContent() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Sign in to view customers</h2>
        <p className="text-sm text-muted">
          Guest visit history, repeat customers, loyalty rewards, and star ratings appear here.
        </p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const [
    headerStore,
    orgSlugRes,
    ordersRes,
    feedbackRes,
    settingsRes,
    redemptionsRes,
    securityRes,
  ] = await Promise.all([
    headers(),
    supabase
      .from("organizations")
      .select("slug")
      .eq("id", ctx.organizationId)
      .maybeSingle(),
    supabase
      .from("orders")
      .select("total_minor_units, status, customer_notes, created_at")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(2000),
    supabase
      .from("feedback")
      .select("id, rating, comment, created_at")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("business_profiles")
      .select(
        "main_menu_order_mode, loyalty_enabled, loyalty_target_orders, loyalty_reward_label",
      )
      .eq("organization_id", ctx.organizationId)
      .maybeSingle(),
    supabase
      .from("loyalty_redemptions")
      .select("phone_key")
      .eq("organization_id", ctx.organizationId)
      .limit(5000),
    supabase
      .from("business_profiles")
      .select("table_pin_enabled, table_pin_code, order_rate_limit_per_min")
      .eq("organization_id", ctx.organizationId)
      .maybeSingle(),
  ]);

  const cleanMenuPath = buildCleanMenuPath(orgSlugRes.data?.slug);
  const publicMenuUrl = cleanMenuPath
    ? `${resolveLiveOriginFromHeaders(headerStore)}${cleanMenuPath}`
    : null;

  const redeemedByPhone: Record<string, number> = {};
  if (!redemptionsRes.error) {
    for (const row of redemptionsRes.data ?? []) {
      if (row.phone_key) {
        redeemedByPhone[row.phone_key] = (redeemedByPhone[row.phone_key] ?? 0) + 1;
      }
    }
  }

  const migrationReady = !settingsRes.error;
  const s = settingsRes.error ? null : settingsRes.data;
  const mainMenuMode = resolveMainMenuOrderMode(s?.main_menu_order_mode);
  const loyaltyConfig: LoyaltyConfig = {
    enabled: Boolean(s?.loyalty_enabled),
    targetOrders: Number(s?.loyalty_target_orders ?? DEFAULT_LOYALTY_CONFIG.targetOrders),
    rewardLabel: s?.loyalty_reward_label?.trim() || DEFAULT_LOYALTY_CONFIG.rewardLabel,
  };

  const securityMigrationReady = !securityRes.error;
  const secRow = securityRes.error ? null : securityRes.data;
  const securityConfig: OrderSecurityConfig = {
    tablePinEnabled: Boolean(secRow?.table_pin_enabled),
    tablePinCode: normalizeTablePin(secRow?.table_pin_code) || null,
    orderRateLimitPerMin: secRow
      ? clampOrderRateLimit(secRow.order_rate_limit_per_min)
      : DEFAULT_ORDER_RATE_LIMIT_PER_MIN,
  };
  const canEditSecurity =
    ctx.roleKey === "owner" || ctx.roleKey === "admin" || ctx.roleKey === "manager";

  const guests = buildGuestDirectory(
    (ordersRes.data ?? []).map((row) => ({
      totalMinorUnits: Number(row.total_minor_units ?? 0),
      status: row.status,
      customerNotes: row.customer_notes,
      createdAt: row.created_at,
    })),
  );

  const feedbackList: FeedbackEntryRow[] = (feedbackRes.data ?? []).map((row) => ({
    id: row.id,
    rating: Number(row.rating),
    comment: row.comment,
    createdAt: row.created_at,
  }));

  return (
    <div className="space-y-5">
      <OrderSecurityCard
        initialConfig={securityConfig}
        migrationReady={securityMigrationReady}
        canEdit={canEditSecurity}
      />
      <LoyaltyBioSettingsCard
        initialMode={mainMenuMode}
        initialLoyalty={loyaltyConfig}
        migrationReady={migrationReady}
        publicMenuUrl={publicMenuUrl}
      />
      <CrmGuestsView
        guests={guests}
        feedbackList={feedbackList}
        loyaltyConfig={loyaltyConfig}
        initialRedeemedByPhone={redeemedByPhone}
      />
    </div>
  );
}

export default function CrmPage() {
  return (
    <DashboardShell
      sectionLabel="Business"
      title="Customers, Loyalty & Bio Link"
      subtitle="Track repeat guests, free reward milestones, ratings, and Instagram bio menu rules."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/crm"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading customers...
          </div>
        }
      >
        <CrmLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
