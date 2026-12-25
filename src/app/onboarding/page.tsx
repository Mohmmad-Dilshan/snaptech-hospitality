import { PortalHeader } from "@/components/shared/portal-header";
import { OnboardingWizard } from "@/components/dashboard/onboarding-wizard";

export default function OnboardingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader
        title="Business Onboarding"
        subtitle="Set up your organization, category, and first outlet in four steps."
      />
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
        <OnboardingWizard />
      </main>
    </div>
  );
}
