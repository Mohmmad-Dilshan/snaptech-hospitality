import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  VenueSettingsForm,
  type VenueSettingsValues,
} from "@/components/dashboard/venue-settings-form";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";

async function VenueSettingsContent() {
  const [ctx, flags] = await Promise.all([
    getAuthenticatedContext(),
    getPlatformFeatureFlags(),
  ]);

  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel space-y-3 rounded-2xl p-6 text-center">
        <h2 className="text-base font-bold text-foreground">Finish setting up your workspace</h2>
        <p className="text-sm text-muted">
          Create your business and first outlet to manage venue settings.
        </p>
        <Link href="/onboarding" className="btn-primary inline-flex !h-10 !text-xs">
          Go to Setup <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const [orgRes, profileRes, outletRes] = await Promise.all([
    supabase
      .from("organizations")
      .select("name, business_type")
      .eq("id", ctx.organizationId)
      .maybeSingle(),
    supabase
      .from("business_profiles")
      .select("business_email, contact_phone, gstin, address_line_1, city, state")
      .eq("organization_id", ctx.organizationId)
      .maybeSingle(),
    ctx.outletId
      ? supabase
          .from("outlets")
          .select("name, address, city, state, phone")
          .eq("id", ctx.outletId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const org = orgRes.data;
  const profile = profileRes.data;
  const outlet = outletRes.data;

  const initialValues: VenueSettingsValues = {
    businessName: org?.name ?? ctx.organizationName ?? "",
    businessType: org?.business_type ?? "restaurant",
    businessEmail: profile?.business_email ?? ctx.email,
    contactPhone: profile?.contact_phone ?? outlet?.phone ?? "",
    gstin: profile?.gstin ?? "",
    outletName: outlet?.name ?? ctx.outletName ?? "",
    address: profile?.address_line_1 ?? outlet?.address ?? "",
    city: profile?.city ?? outlet?.city ?? "",
    state: profile?.state ?? outlet?.state ?? "",
  };

  const canEditRole = ctx.roleKey === "owner" || ctx.roleKey === "admin";

  return (
    <VenueSettingsForm
      initialValues={initialValues}
      editingEnabled={flags.venue_settings}
      canEditRole={canEditRole}
    />
  );
}

export default function SettingsPage() {
  return (
    <DashboardShell
      sectionLabel="Settings"
      title="Venue Settings"
      subtitle="Keep your business name, phone, GSTIN, and address up to date."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/settings"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading venue settings...
          </div>
        }
      >
        <VenueSettingsContent />
      </Suspense>
    </DashboardShell>
  );
}
