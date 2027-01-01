import Link from "next/link";
import { AuthShell } from "@/components/shared/auth-shell";
import { SetPasswordForm } from "@/components/shared/set-password-form";

export default function SetPasswordPage() {
  return (
    <AuthShell
      heading="Set your password"
      subheading="Choose a strong password to finish activating your account."
      footer={
        <>
          Already have a password?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <SetPasswordForm />
    </AuthShell>
  );
}
