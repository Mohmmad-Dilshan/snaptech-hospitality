import { Suspense } from "react";
import Link from "next/link";
import { PortalHeader } from "@/components/shared/portal-header";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { formatINR } from "@/lib/money";
import { hashQrToken } from "@/lib/qr/token";
import { isSupabaseConfigured } from "@/config/env";

async function CustomerQrContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const rawToken = params.token?.trim();

  if (!rawToken) {
    return (
      <div className="glass-panel w-full max-w-lg rounded-3xl p-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 font-bold text-primary">
          QR
        </div>
        <h2 className="mt-4 text-lg font-semibold text-foreground">
          Scan a table or room QR code
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Open the link printed on your table or room QR code to view the live menu — no app
          install or login required.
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
    .select("id, organization_id, outlet_id, label, resource_type, status, outlets(name), organizations(name)")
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

  const { data: items } = await admin
    .from("menu_items")
    .select("id, name, description, base_price_minor_units, dietary_type, is_available, menu_categories(name)")
    .eq("organization_id", qr.organization_id)
    .eq("outlet_id", qr.outlet_id)
    .eq("is_available", true)
    .order("name", { ascending: true });

  return (
    <div className="w-full max-w-2xl space-y-5">
      <div className="glass-panel rounded-3xl p-6">
        <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary">
          {qr.label}
        </span>
        <h2 className="mt-2 text-2xl font-semibold text-foreground">
          {orgName ?? "Digital Menu"}
        </h2>
        {outletName && <p className="text-sm text-muted">{outletName}</p>}
      </div>

      {!items || items.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-center text-sm text-muted">
          No menu items are currently available for this outlet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const catRel = item.menu_categories as
              | { name?: string }
              | { name?: string }[]
              | null
              | undefined;
            const catName = Array.isArray(catRel) ? catRel[0]?.name : catRel?.name;
            return (
              <div key={item.id} className="glass-card flex items-center justify-between gap-4 rounded-2xl p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        item.dietary_type === "non_veg" ? "bg-danger" : "bg-success"
                      }`}
                    />
                    <h3 className="truncate font-semibold text-foreground">{item.name}</h3>
                  </div>
                  {catName && <p className="mt-0.5 text-xs text-muted">{catName}</p>}
                  {item.description && (
                    <p className="mt-1 text-xs text-muted">{item.description}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold text-foreground">
                    {formatINR(Number(item.base_price_minor_units))}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="text-center text-xs text-muted">
        Powered by <Link href="/" className="font-medium text-primary hover:underline">SnapTech Digital</Link>
      </div>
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
      <PortalHeader title="Digital Menu" subtitle="Browse live menu items without logging in." />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-6 py-10">
        <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading menu...</div>}>
          <CustomerQrContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
