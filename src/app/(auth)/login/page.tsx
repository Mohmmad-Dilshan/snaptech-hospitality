import Link from "next/link";
import { PortalHeader } from "@/components/shared/portal-header";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader title="Sign in" subtitle="Authentication will be wired to Supabase Auth in Phase 1." />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <div className="w-full rounded-xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold text-foreground">Account login</h2>
          <p className="mt-2 text-sm text-muted">
            Configure <code className="rounded bg-background px-1 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="rounded bg-background px-1 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
            <code className="rounded bg-background px-1 py-0.5 text-xs">.env.local</code> before enabling sign-in.
          </p>
          <div className="mt-6 text-sm text-muted">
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
