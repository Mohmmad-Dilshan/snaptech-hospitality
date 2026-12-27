import { headers } from "next/headers";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BillingCalculator } from "@/components/dashboard/billing-calculator";
import { TenantRazorpayCard } from "@/components/dashboard/tenant-razorpay-card";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { getPublicEnv } from "@/config/env";
import { getTenantRazorpayStatus } from "@/lib/payments/tenant-razorpay";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";

function trimTrailingSlashes(url: string): string {
  let clean = url.trim();
  while (clean.endsWith("/")) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

function resolveWebhookBaseUrl(headerStore: Headers): string {
  const configured = trimTrailingSlashes(getPublicEnv().NEXT_PUBLIC_APP_URL);
  const isLocalConfigured =
    configured.includes("localhost") || configured.includes("127.0.0.1");

  if (!isLocalConfigured) {
    return configured;
  }

  const forwardedHost = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  if (forwardedHost && !forwardedHost.includes("localhost") && !forwardedHost.includes("127.0.0.1")) {
    const proto = headerStore.get("x-forwarded-proto") ?? "https";
    return trimTrailingSlashes(`${proto}://${forwardedHost}`);
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) {
    return trimTrailingSlashes(`https://${vercelProd}`);
  }

  return configured;
}

async function ClientPaymentSection() {
  const [ctx, flags, headerStore] = await Promise.all([
    getAuthenticatedContext(),
    getPlatformFeatureFlags(),
    headers(),
  ]);

  if (!ctx?.organizationId) {
    return (
      <TenantRazorpayCard
        globalFlagOn={flags.online_payments}
        orgToggleOn={false}
        connected={false}
        keyIdPreview={null}
        hasWebhookSecret={false}
        migrationReady={true}
        webhookUrl={null}
        canManage={false}
      />
    );
  }

  const status = await getTenantRazorpayStatus(ctx.organizationId);
  const baseUrl = resolveWebhookBaseUrl(headerStore);
  const webhookUrl = `${baseUrl}/api/payments/webhook/${ctx.organizationId}`;
  const canManage = ctx.roleKey === "owner" || ctx.roleKey === "admin";

  return (
    <TenantRazorpayCard
      globalFlagOn={status.globalFlagOn}
      orgToggleOn={status.orgToggleOn}
      connected={status.connected}
      keyIdPreview={status.keyIdPreview}
      hasWebhookSecret={status.hasWebhookSecret}
      migrationReady={status.migrationReady}
      webhookUrl={webhookUrl}
      canManage={canManage}
    />
  );
}

export default function BillingPage() {
  return (
    <DashboardShell
      sectionLabel="Management"
      title="Billing & GST"
      subtitle="Calculate GST bills, split checks by guests, and connect your own Razorpay when needed."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/billing"
    >
      <div className="space-y-6">
        <BillingCalculator />

        <Suspense
          fallback={
            <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
              Loading payment settings...
            </div>
          }
        >
          <ClientPaymentSection />
        </Suspense>
      </div>
    </DashboardShell>
  );
}
