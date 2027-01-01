"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { isPasswordSetupHash } from "@/lib/url/safe-redirect";
import { loginAction, type AuthActionResult } from "@/modules/auth/actions";

const initialState: AuthActionResult | null = null;

export function LoginForm({
  authError,
}: Readonly<{
  authError?: string;
}> = {}) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isPasswordSetupHash(globalThis.location.hash)) {
      globalThis.location.replace(`/set-password${globalThis.location.hash}`);
    }
  }, []);

  const bannerMessage =
    state?.message ??
    (authError === "link_expired"
      ? "That invite or reset link expired or was already used. Request a fresh link or ask your venue owner."
      : "");

  return (
    <form action={formAction} className="space-y-4">
      {bannerMessage && (
        <div
          role="alert"
          className={`rounded-xl border px-3.5 py-2.5 text-sm ${
            state?.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-warning/30 bg-warning/10 text-foreground"
          }`}
        >
          {bannerMessage}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-xs font-semibold text-foreground">
          Work email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="owner@yourbusiness.in"
          className="input-field mt-1.5"
        />
        {state?.fieldErrors?.email && (
          <p className="mt-1 text-xs text-danger">{state.fieldErrors.email[0]}</p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="block text-xs font-semibold text-foreground">
            Password
          </label>
          <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <div className="relative mt-1.5">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Enter your password"
            className="input-field pr-10"
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:text-foreground"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {state?.fieldErrors?.password && (
          <p className="mt-1 text-xs text-danger">{state.fieldErrors.password[0]}</p>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full mt-2">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending ? "Signing in..." : "Sign in to workspace"}
      </button>
    </form>
  );
}
