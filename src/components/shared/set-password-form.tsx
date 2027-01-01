"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseBrowserClient } from "@/lib/database/supabase/client";
import { setNewPasswordAction, type AuthActionResult } from "@/modules/auth/actions";

const initialState: AuthActionResult | null = null;

type SessionState = "checking" | "ready" | "missing";

export function SetPasswordForm() {
  const [state, formAction, pending] = useActionState(setNewPasswordAction, initialState);
  const [sessionState, setSessionState] = useState<SessionState>("checking");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      if (!isSupabaseConfigured()) {
        if (active) setSessionState("missing");
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const rawHash = globalThis.location.hash.startsWith("#")
        ? globalThis.location.hash.slice(1)
        : "";
      const hashParams = new URLSearchParams(rawHash);
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        globalThis.history.replaceState(
          null,
          "",
          globalThis.location.pathname + globalThis.location.search,
        );
        if (!active) return;
        setSessionState(error ? "missing" : "ready");
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (active) setSessionState(user ? "ready" : "missing");
    }

    void bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  if (sessionState === "checking") {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Verifying your secure link...
      </div>
    );
  }

  if (sessionState === "missing") {
    return (
      <div className="space-y-4 text-center">
        <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
          This invite or reset link has expired or was already used. Request a fresh link to continue.
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/forgot-password" className="btn-primary flex-1">
            Request reset link
          </Link>
          <Link href="/login" className="btn-secondary flex-1">
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary-soft px-3.5 py-2.5 text-xs font-medium text-primary">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>Link verified. Create your password to open your workspace.</span>
      </div>

      {state?.message && (
        <div
          role="alert"
          className="rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-sm text-foreground"
        >
          {state.message}
        </div>
      )}

      <div>
        <label htmlFor="password" className="block text-xs font-semibold text-foreground">
          New password
        </label>
        <div className="relative mt-1.5">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            placeholder="Min 8 chars, 1 capital & 1 number"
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

      <div>
        <label htmlFor="confirmPassword" className="block text-xs font-semibold text-foreground">
          Confirm password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          required
          placeholder="Re-enter your new password"
          className="input-field mt-1.5"
        />
        {state?.fieldErrors?.confirmPassword && (
          <p className="mt-1 text-xs text-danger">{state.fieldErrors.confirmPassword[0]}</p>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full mt-2">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending ? "Saving password..." : "Save password & continue"}
      </button>
    </form>
  );
}
