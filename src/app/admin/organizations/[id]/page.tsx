import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  OrganizationDetailView,
  type OrgDetailData,
} from "@/components/admin/organization-detail-view";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { DEFAULT_LOYALTY_CONFIG, resolveMainMenuOrderMode } from "@/modules/crm/loyalty";
import {
  DEFAULT_ORDER_RATE_LIMIT_PER_MIN,
  clampOrderRateLimit,
  normalizeTablePin,
} from "@/modules/orders/security";
import { computeOrgSubscriptionLifecycle } from "@/modules/subscriptions/lifecycle";

type RawOrg = {
  id: string;
  name: string;
  slug: string;
  business_type: string;
  status: string;
  created_at: string;
  plan_code?: string | null;
  online_payments_enabled?: boolean | null;
};

type RawMenuRow = {
  id: string;
  name: string;
  base_price_minor_units: number | string;
  compare_at_price_minor_units?: number | string | null;
  dietary_type?: string | null;
  is_available: boolean;
  menu_categories?: { name?: string } | { name?: string }[] | null;
};

function extractCategoryName(rel: RawMenuRow["menu_categories"]): string | null {
  if (!rel) return null;
  if (Array.isArray(rel)) return rel[0]?.name ?? null;
  return rel.name ?? null;
}

async function fetchOrganizationDetail(orgId: string): Promise<OrgDetailData | null> {
  const admin = createSupabaseAdminClient();

  const [
    orgRes,
    brandingRes,
    outletsRes,
    membersRes,
    menuRes,
    qrRes,
    ordersRes,
    feedbackRes,
    serviceRes,
    gatewayRes,
    subRes,
    secRes,
  ] = await Promise.all([
    admin
      .from("organizations")
      .select("id, name, slug, business_type, status, created_at, plan_code, online_payments_enabled")
      .eq("id", orgId)
      .maybeSingle(),
    admin
      .from("business_profiles")
      .select(
        "banner_url, logo_url, promo_banner_text, instagram_url, whatsapp_number, maps_url, facebook_url",
      )
      .eq("organization_id", orgId)
      .maybeSingle(),
    admin
      .from("outlets")
      .select("id, name, city, state, phone")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: true }),
    admin
      .from("organization_members")
      .select("id, user_id, role_key, is_active, created_at, user_profiles(email, full_name)")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: true })
      .limit(50),
    admin
      .from("menu_items")
      .select(
        "id, name, base_price_minor_units, compare_at_price_minor_units, dietary_type, is_available, menu_categories(name)",
      )
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("qr_codes")
      .select("id, label, resource_type, status, created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("orders")
      .select("id, order_number, status, payment_status, total_minor_units, customer_notes, created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("feedback")
      .select("id, rating, comment, created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false })
      .limit(30),
    admin
      .from("table_service_requests")
      .select("id, source_label, request_type, status, note, created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false })
      .limit(30),
    admin
      .from("organization_payment_configs")
      .select("is_configured")
      .eq("organization_id", orgId)
      .maybeSingle(),
    admin
      .from("subscriptions")
      .select("status, trial_ends_at, current_period_end, updated_at")
      .eq("organization_id", orgId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from("business_profiles")
      .select(
        "table_pin_enabled, table_pin_code, order_rate_limit_per_min, main_menu_order_mode, loyalty_enabled, loyalty_target_orders, loyalty_reward_label",
      )
      .eq("organization_id", orgId)
      .maybeSingle(),
  ]);

  let rawOrg = orgRes.data as RawOrg | null;
  const controlsReady = !orgRes.error;
  if (orgRes.error) {
    const fallback = await admin
      .from("organizations")
      .select("id, name, slug, business_type, status, created_at")
      .eq("id", orgId)
      .maybeSingle();
    rawOrg = fallback.data as RawOrg | null;
  }

  if (!rawOrg) return null;

  const subRow = subRes.error ? null : subRes.data;
  const lifecycle = computeOrgSubscriptionLifecycle(
    rawOrg.created_at,
    subRow
      ? {
          status: subRow.status,
          trialEndsAt: subRow.trial_ends_at,
          currentPeriodEnd: subRow.current_period_end,
        }
      : null,
  );

  const secRow = secRes.error ? null : secRes.data;
  const securityControls = {
    tablePinEnabled: Boolean(secRow?.table_pin_enabled),
    tablePinCode: normalizeTablePin(secRow?.table_pin_code) || null,
    orderRateLimitPerMin: secRow
      ? clampOrderRateLimit(secRow.order_rate_limit_per_min)
      : DEFAULT_ORDER_RATE_LIMIT_PER_MIN,
    mainMenuOrderMode: resolveMainMenuOrderMode(secRow?.main_menu_order_mode),
    loyaltyEnabled: Boolean(secRow?.loyalty_enabled),
    loyaltyTargetOrders: Number(
      secRow?.loyalty_target_orders ?? DEFAULT_LOYALTY_CONFIG.targetOrders,
    ),
    loyaltyRewardLabel:
      secRow?.loyalty_reward_label?.trim() || DEFAULT_LOYALTY_CONFIG.rewardLabel,
  };

  const rawMenus = (menuRes.data ?? []) as RawMenuRow[];
  const rawQrs = qrRes.data ?? [];
  const rawOrders = ordersRes.data ?? [];
  const rawFeedback = feedbackRes.data ?? [];

  const avgRating =
    rawFeedback.length > 0
      ? rawFeedback.reduce((sum, f) => sum + Number(f.rating ?? 0), 0) / rawFeedback.length
      : null;

  const grossRevenueMinor = rawOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_minor_units ?? 0), 0);

  return {
    id: rawOrg.id,
    name: rawOrg.name,
    slug: rawOrg.slug,
    businessType: rawOrg.business_type,
    status: rawOrg.status,
    planCode: rawOrg.plan_code ?? "free",
    onlinePaymentsEnabled: Boolean(rawOrg.online_payments_enabled),
    createdAt: rawOrg.created_at,
    controlsReady,
    gatewayConnected: Boolean(!gatewayRes.error && gatewayRes.data?.is_configured),
    lifecycle,
    securityControls,
    branding: {
      bannerUrl: brandingRes.data?.banner_url ?? null,
      logoUrl: brandingRes.data?.logo_url ?? null,
      promoBannerText: brandingRes.data?.promo_banner_text ?? null,
      instagramUrl: brandingRes.data?.instagram_url ?? null,
      whatsappNumber: brandingRes.data?.whatsapp_number ?? null,
      mapsUrl: brandingRes.data?.maps_url ?? null,
      facebookUrl: brandingRes.data?.facebook_url ?? null,
    },
    outlets: (outletsRes.data ?? []).map((o) => ({
      id: o.id,
      name: o.name,
      city: o.city ?? null,
      state: o.state ?? null,
      phone: o.phone ?? null,
    })),
    members: (membersRes.data ?? []).map((m) => {
      const profileRel = m.user_profiles as
        | { email?: string; full_name?: string | null }
        | { email?: string; full_name?: string | null }[]
        | null
        | undefined;
      const profile = Array.isArray(profileRel) ? profileRel[0] : profileRel;
      return {
        id: m.id,
        email: profile?.email ?? m.user_id,
        fullName: profile?.full_name ?? null,
        roleKey: m.role_key,
        isActive: Boolean(m.is_active),
        createdAt: m.created_at,
      };
    }),
    menuItems: rawMenus.map((item) => ({
      id: item.id,
      name: item.name,
      categoryName: extractCategoryName(item.menu_categories),
      basePriceMinor: Number(item.base_price_minor_units ?? 0),
      compareAtPriceMinor:
        item.compare_at_price_minor_units === null ||
        item.compare_at_price_minor_units === undefined
          ? null
          : Number(item.compare_at_price_minor_units),
      dietaryType: item.dietary_type ?? null,
      isAvailable: Boolean(item.is_available),
    })),
    qrCodes: rawQrs.map((q) => ({
      id: q.id,
      label: q.label,
      resourceType: q.resource_type,
      status: q.status,
      createdAt: q.created_at,
    })),
    orders: rawOrders.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      status: o.status,
      paymentStatus: o.payment_status,
      totalMinor: Number(o.total_minor_units ?? 0),
      customerNotes: o.customer_notes ?? null,
      createdAt: o.created_at,
    })),
    feedback: rawFeedback.map((f) => ({
      id: f.id,
      rating: Number(f.rating ?? 0),
      comment: f.comment ?? null,
      createdAt: f.created_at,
    })),
    serviceRequests: (serviceRes.error ? [] : (serviceRes.data ?? [])).map((r) => ({
      id: r.id,
      sourceLabel: r.source_label,
      requestType: r.request_type,
      status: r.status,
      note: r.note ?? null,
      createdAt: r.created_at,
    })),
    stats: {
      totalDishes: rawMenus.length,
      activeDishes: rawMenus.filter((m) => m.is_available).length,
      totalQrs: rawQrs.length,
      activeQrs: rawQrs.filter((q) => q.status === "active").length,
      totalOrders: rawOrders.length,
      grossRevenueMinor,
      avgRating,
    },
  };
}

async function OrganizationDetailBody({ id }: Readonly<{ id: string }>) {
  const detail = await fetchOrganizationDetail(id);
  if (!detail) notFound();
  return <OrganizationDetailView initialData={detail} />;
}

async function OrganizationDetailContent({
  params,
}: {
  readonly params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AdminShellGate>
      <OrganizationDetailBody id={id} />
    </AdminShellGate>
  );
}

export default function AdminOrganizationDetailPage({
  params,
}: {
  readonly params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoadingState />}>
      <OrganizationDetailContent params={params} />
    </Suspense>
  );
}
