import Link from "next/link";
import { AuthShell } from "@/components/shared/auth-shell";
import { ForgotPasswordForm } from "@/components/shared/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      heading="Reset your password"
      subheading="Enter your registered email and we will send a secure reset link."
      footer={
        <Link href="/login" className="font-semibold text-primary hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
