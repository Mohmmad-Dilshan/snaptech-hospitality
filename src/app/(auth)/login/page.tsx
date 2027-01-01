import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/shared/auth-shell";
import { LoginForm } from "@/components/shared/login-form";

async function LoginFormSlot({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ auth_error?: string }>;
}>) {
  const params = await searchParams;
  return <LoginForm authError={params.auth_error} />;
}

export default function LoginPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ auth_error?: string }>;
}>) {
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
      <Suspense fallback={<LoginForm />}>
        <LoginFormSlot searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
