import { Suspense } from "react";
import Link from "next/link";
import { QrCode } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { hashQrToken } from "@/lib/qr/token";
import {
  PublicCustomerMenu,
  PublicMenuShell,
} from "@/components/customer/public-customer-menu";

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
      "id, organization_id, outlet_id, label, resource_type, status, outlets(name), organizations(name, slug)",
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

  const orgRel = qr.organizations as
    | { name?: string; slug?: string }
    | { name?: string; slug?: string }[]
    | null
    | undefined;
  const outletRel = qr.outlets as
    | { name?: string }
    | { name?: string }[]
    | null
    | undefined;
  const org = Array.isArray(orgRel) ? orgRel[0] : orgRel;
  const outletName = Array.isArray(outletRel) ? outletRel[0]?.name : outletRel?.name;

  return (
    <PublicCustomerMenu
      organizationId={qr.organization_id}
      outletId={qr.outlet_id}
      orgName={org?.name}
      orgSlug={org?.slug}
      outletName={outletName}
      resourceType={qr.resource_type}
      qrLabel={qr.label}
      rawToken={rawToken}
    />
  );
}

export default function CustomerPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ token?: string }>;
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
        <CustomerQrContent searchParams={searchParams} />
      </Suspense>
    </PublicMenuShell>
  );
}
