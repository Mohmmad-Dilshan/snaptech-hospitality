import Link from "next/link";
import { PortalHeader } from "@/components/shared/portal-header";
import { ForgotPasswordForm } from "@/components/shared/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader
        title="Reset password"
        subtitle="Recover access to your SnapTech Hospitality account."
      />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <div className="w-full rounded-xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold text-foreground">Forgot your password?</h2>
          <p className="mt-1 text-sm text-muted">
            Enter the email linked to your account and we will send a password reset link.
          </p>
          <div className="mt-6">
            <ForgotPasswordForm />
          </div>
          <div className="mt-6 border-t border-border pt-4 text-sm text-muted">
            <Link href="/login" className="font-medium text-primary hover:underline">
              ← Back to sign in
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
