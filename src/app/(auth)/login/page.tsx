import Link from "next/link";
import { AuthShell } from "@/components/shared/auth-shell";
import { LoginForm } from "@/components/shared/login-form";

export default function LoginPage() {
  return (
    <AuthShell
      heading="Welcome back"
      subheading="Sign in with your work email to open your workspace."
      footer={
        <>
          New to SnapTech Digital?{" "}
          <Link href="/register" className="font-semibold text-primary hover:underline">
            Start your free trial
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
