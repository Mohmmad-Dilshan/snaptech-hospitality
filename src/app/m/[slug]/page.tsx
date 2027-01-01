import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Store } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { decryptQrToken } from "@/lib/qr/token";
import { isValidMenuSlug, normalizeMenuSlug } from "@/lib/url/menu-slug";
import { getQrEncryptionSecret } from "@/modules/qr/service";
import {
  PublicCustomerMenu,
  PublicMenuShell,
} from "@/components/customer/public-customer-menu";

export async function generateMetadata({
  params,
}: Readonly<{
  params: Promise<{ slug: string }>;
}>): Promise<Metadata> {
  const { slug } = await params;
  const cleanSlug = normalizeMenuSlug(slug);
  if (!isValidMenuSlug(cleanSlug) || !isSupabaseConfigured()) {
    return { title: "Digital Menu" };
  }

  const admin = createSupabaseAdminClient();
  const { data: org } = await admin
    .from("organizations")
    .select("name")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (!org?.name) {
    return {
      title: "Menu Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${org.name} — Live Menu`,
    description: `Browse the live menu, today's offers, and reviews for ${org.name}.`,
  };
}

async function CleanSlugMenuContent({
  params,
}: Readonly<{
  params: Promise<{ slug: string }>;
}>) {
  const { slug } = await params;
  const cleanSlug = normalizeMenuSlug(slug);

  if (!isValidMenuSlug(cleanSlug)) {
    return (
      <div className="surface-panel w-full max-w-md rounded-3xl p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Store className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-foreground">Menu link not found</h1>
        <p className="text-sm text-muted">
          Please check the venue link or scan the QR code at the table.
        </p>
        <Link href="/" className="btn-secondary inline-flex !h-9 !text-xs">
          About {APP_CONFIG.brand}
        </Link>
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
  const { data: org } = await admin
    .from("organizations")
    .select("id, name, slug, status")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (!org || org.status === "suspended" || org.status === "archived") {
    return (
      <div className="surface-panel w-full max-w-md rounded-3xl p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <Store className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-foreground">Menu currently unavailable</h1>
        <p className="text-sm text-muted">
          This venue menu is not live right now. Please contact the venue directly.
        </p>
      </div>
    );
  }

  const [outletRes, menuQrRes] = await Promise.all([
    admin
      .from("outlets")
      .select("id, name")
      .eq("organization_id", org.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    admin
      .from("qr_codes")
      .select("outlet_id, label, encrypted_token, outlets(name)")
      .eq("organization_id", org.id)
      .eq("resource_type", "menu")
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const secret = getQrEncryptionSecret();
  const menuQr = menuQrRes.data;
  const decryptedToken =
    menuQr?.encrypted_token && secret
      ? decryptQrToken(menuQr.encrypted_token, secret)
      : null;

  const menuOutletRel = menuQr?.outlets as
    | { name?: string }
    | { name?: string }[]
    | null
    | undefined;
  const menuOutletName = Array.isArray(menuOutletRel)
    ? menuOutletRel[0]?.name
    : menuOutletRel?.name;

  const outletId = menuQr?.outlet_id ?? outletRes.data?.id;
  const outletName = menuOutletName ?? outletRes.data?.name ?? null;

  if (!outletId) {
    return (
      <div className="surface-panel w-full max-w-md rounded-3xl p-8 text-center space-y-3">
        <h1 className="text-lg font-bold text-foreground">{org.name}</h1>
        <p className="text-sm text-muted">
          Menu setup is in progress. Please check back shortly.
        </p>
      </div>
    );
  }

  return (
    <PublicCustomerMenu
      organizationId={org.id}
      outletId={outletId}
      orgName={org.name}
      orgSlug={org.slug}
      outletName={outletName}
      resourceType="menu"
      qrLabel={menuQr?.label || "Main Menu"}
      rawToken={decryptedToken}
    />
  );
}

export default function CleanSlugMenuPage({
  params,
}: Readonly<{
  params: Promise<{ slug: string }>;
}>) {
  return (
    <PublicMenuShell>
      <Suspense
        fallback={
          <div className="surface-panel w-full max-w-xl rounded-2xl p-6 text-center text-sm text-muted">
            Loading menu...
          </div>
        }
      >
        <CleanSlugMenuContent params={params} />
      </Suspense>
    </PublicMenuShell>
  );
}
