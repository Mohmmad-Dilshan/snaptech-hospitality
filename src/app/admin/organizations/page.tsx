import { Suspense } from "react";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  OrganizationsTable,
  type AdminOrgRow,
} from "@/components/admin/organizations-table";
import { ShowcaseSeedPanel } from "@/components/admin/showcase-seed-panel";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { decryptQrToken } from "@/lib/qr/token";
import { resolveLiveOriginFromHeaders } from "@/lib/url/request-origin";
import { SHOWCASE_VENUES } from "@/modules/admin/showcase-data";
import { getQrEncryptionSecret } from "@/modules/qr/service";
import { computeOrgSubscriptionLifecycle } from "@/modules/subscriptions/lifecycle";

type RawAdminOrg = {
  id: string;
  name: string;
  slug: string;
  business_type: string;
  status: string;
  created_at: string;
  plan_code?: string | null;
  online_payments_enabled?: boolean | null;
};

type RawSub = {
  organization_id: string;
  status: string;
  trial_ends_at?: string | null;
  current_period_end?: string | null;
  updated_at?: string | null;
};

type RawProfile = {
  organization_id: string;
  banner_url?: string | null;
  logo_url?: string | null;
  city?: string | null;
};

type RawQr = {
  organization_id: string;
  encrypted_token?: string | null;
};

function countByOrg(rows: Array<{ organization_id: string }> | null): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows ?? []) {
    counts.set(row.organization_id, (counts.get(row.organization_id) ?? 0) + 1);
  }
  return counts;
}

const DEMO_SLUG_SET = new Set(SHOWCASE_VENUES.map((v) => v.slug));

async function buildOrgQrPreviewMap(
  qrRows: readonly RawQr[],
  qrSecret: string | null,
  origin: string,
): Promise<Map<string, { path: string; dataUrl: string }>> {
  const map = new Map<string, { path: string; dataUrl: string }>();
  if (!qrSecret) return map;

  const firstTokenByOrg = new Map<string, string>();
  for (const row of qrRows) {
    if (firstTokenByOrg.has(row.organization_id) || !row.encrypted_token) continue;
    const raw = decryptQrToken(row.encrypted_token, qrSecret);
    if (raw) {
      firstTokenByOrg.set(row.organization_id, raw);
    }
  }

  await Promise.all(
    Array.from(firstTokenByOrg.entries()).map(async ([orgId, rawToken]) => {
      const path = `/customer?token=${encodeURIComponent(rawToken)}`;
      try {
        const dataUrl = await QRCode.toDataURL(`${origin}${path}`, {
          width: 360,
          margin: 2,
          color: { dark: "#0b1526", light: "#ffffff" },
        });
        map.set(orgId, { path, dataUrl });
      } catch {
        // Ignore single QR render failure
      }
    }),
  );

  return map;
}

async function OrganizationsBody() {
  const admin = createSupabaseAdminClient();
  const qrSecret = getQrEncryptionSecret();
  const origin = resolveLiveOriginFromHeaders(await headers());

  const [orgsRes, profilesRes, qrRes, subsRes, rpcCountsRes] = await Promise.all([
    admin
      .from("organizations")
      .select("id, name, slug, business_type, status, created_at, plan_code, online_payments_enabled")
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("business_profiles")
      .select("organization_id, banner_url, logo_url, city"),
    admin
      .from("qr_codes")
      .select("organization_id, encrypted_token")
      .eq("status", "active")
      .order("created_at", { ascending: true }),
    admin
      .from("subscriptions")
      .select("organization_id, status, trial_ends_at, current_period_end, updated_at")
      .order("updated_at", { ascending: false }),
    admin.rpc("get_admin_org_counts"),
  ]);

  let rawOrgs: RawAdminOrg[] = (orgsRes.data ?? []) as RawAdminOrg[];
  const controlsReady = !orgsRes.error;
  if (orgsRes.error) {
    const fallback = await admin
      .from("organizations")
      .select("id, name, slug, business_type, status, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    rawOrgs = (fallback.data ?? []) as RawAdminOrg[];
  }

  // Graceful fallback if banner_url column is missing before migration
  let rawProfiles: RawProfile[] = (profilesRes.data ?? []) as RawProfile[];
  if (profilesRes.error) {
    const fallbackProf = await admin
      .from("business_profiles")
      .select("organization_id, logo_url, city");
    rawProfiles = (fallbackProf.data ?? []) as RawProfile[];
  }

  const profileMap = new Map<string, RawProfile>();
  for (const p of rawProfiles) {
    profileMap.set(p.organization_id, p);
  }

  const latestSubByOrg = new Map<string, RawSub>();
  if (!subsRes.error) {
    for (const s of (subsRes.data ?? []) as RawSub[]) {
      if (!latestSubByOrg.has(s.organization_id)) {
        latestSubByOrg.set(s.organization_id, s);
      }
    }
  }

  const qrRows = (qrRes.error ? [] : (qrRes.data ?? [])) as RawQr[];
  const qrPreviewMap = await buildOrgQrPreviewMap(qrRows, qrSecret, origin);

  const menuCounts = new Map<string, number>();
  const orderCounts = new Map<string, number>();
  const qrCounts = countByOrg(qrRows);

  if (!rpcCountsRes.error && Array.isArray(rpcCountsRes.data)) {
    for (const row of rpcCountsRes.data as Array<{
      organization_id: string;
      menu_count: number | string;
      order_count: number | string;
      qr_count: number | string;
    }>) {
      menuCounts.set(row.organization_id, Number(row.menu_count ?? 0));
      orderCounts.set(row.organization_id, Number(row.order_count ?? 0));
      qrCounts.set(row.organization_id, Number(row.qr_count ?? 0));
    }
  } else {
    // Migration 0017 not applied yet: use exact HEAD counts (no full row downloads)
    await Promise.all(
      rawOrgs.map(async (org) => {
        const [mRes, oRes] = await Promise.all([
          admin
            .from("menu_items")
            .select("id", { count: "exact", head: true })
            .eq("organization_id", org.id),
          admin
            .from("orders")
            .select("id", { count: "exact", head: true })
            .eq("organization_id", org.id),
        ]);
        menuCounts.set(org.id, mRes.count ?? 0);
        orderCounts.set(org.id, oRes.count ?? 0);
      }),
    );
  }
  const existingDemoCount = rawOrgs.filter((r) => DEMO_SLUG_SET.has(r.slug)).length;

  const rows: AdminOrgRow[] = rawOrgs.map((row) => {
    const prof = profileMap.get(row.id);
    const qrInfo = qrPreviewMap.get(row.id);
    const sub = latestSubByOrg.get(row.id);
    const lifecycle = computeOrgSubscriptionLifecycle(
      row.created_at,
      sub
        ? {
            status: sub.status,
            trialEndsAt: sub.trial_ends_at,
            currentPeriodEnd: sub.current_period_end,
          }
        : null,
    );
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      businessType: row.business_type,
      status: row.status,
      createdAt: row.created_at,
      planCode: row.plan_code ?? "free",
      onlinePaymentsEnabled: Boolean(row.online_payments_enabled),
      menuCount: menuCounts.get(row.id) ?? 0,
      qrCount: qrCounts.get(row.id) ?? 0,
      orderCount: orderCounts.get(row.id) ?? 0,
      bannerUrl: prof?.banner_url ?? null,
      logoUrl: prof?.logo_url ?? null,
      city: prof?.city ?? null,
      sampleMenuPath: qrInfo?.path ?? null,
      qrDataUrl: qrInfo?.dataUrl ?? null,
      lifecycle,
    };
  });

  return (
    <div className="space-y-4">
      <ShowcaseSeedPanel existingDemoCount={existingDemoCount} />
      <OrganizationsTable rows={rows} controlsReady={controlsReady} />
    </div>
  );
}

export default function AdminOrganizationsPage() {
  return (
    <Suspense fallback={<AdminLoadingState />}>
      <AdminShellGate>
        <OrganizationsBody />
      </AdminShellGate>
    </Suspense>
  );
}
