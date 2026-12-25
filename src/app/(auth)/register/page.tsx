import Link from "next/link";
import { PortalHeader } from "@/components/shared/portal-header";

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader
        title="Create account"
        subtitle="Multi-step business onboarding will be implemented in Phase 1."
      />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <div className="w-full rounded-xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold text-foreground">Register your business</h2>
          <p className="mt-2 text-sm text-muted">
            Onboarding will guide owners through organization creation, business type selection,
            outlet setup, and role-based staff access.
          </p>
          <div className="mt-6 text-sm text-muted">
            Already registered?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
