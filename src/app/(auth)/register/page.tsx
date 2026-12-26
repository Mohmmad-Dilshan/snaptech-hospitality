import Link from "next/link";
import { AuthShell } from "@/components/shared/auth-shell";
import { RegisterForm } from "@/components/shared/register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      heading="Create your workspace"
      subheading="Get 30 days free with every hospitality module unlocked. No card required."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
