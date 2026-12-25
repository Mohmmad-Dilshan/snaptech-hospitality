import Link from "next/link";
import { PortalHeader } from "@/components/shared/portal-header";
import { RegisterForm } from "@/components/shared/register-form";

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader
        title="Create account"
        subtitle="Register to launch your hospitality workspace."
      />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <div className="w-full rounded-xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold text-foreground">Get started</h2>
          <p className="mt-1 text-sm text-muted">
            After registering, guided onboarding will set up your organization and first outlet.
          </p>
          <div className="mt-6">
            <RegisterForm />
          </div>
          <div className="mt-6 border-t border-border pt-4 flex items-center justify-between text-sm text-muted">
            <span>
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-primary hover:underline">
                Sign in
              </Link>
            </span>
            <Link href="/onboarding" className="text-xs font-medium text-foreground hover:underline">
              Preview onboarding →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
