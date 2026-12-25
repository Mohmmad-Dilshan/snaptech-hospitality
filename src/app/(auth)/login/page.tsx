import Link from "next/link";
import { PortalHeader } from "@/components/shared/portal-header";
import { LoginForm } from "@/components/shared/login-form";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader title="Sign in" subtitle="Access your organization dashboard securely." />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <div className="w-full rounded-xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold text-foreground">Welcome back</h2>
          <p className="mt-1 text-sm text-muted">Sign in with your email and password.</p>
          <div className="mt-6">
            <LoginForm />
          </div>
          <div className="mt-6 border-t border-border pt-4 text-sm text-muted">
            New organization?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Create an account
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
