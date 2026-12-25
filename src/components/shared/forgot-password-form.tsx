"use client";

import { useActionState } from "react";
import { forgotPasswordAction, type AuthActionResult } from "@/modules/auth/actions";

const initialState: AuthActionResult | null = null;

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state?.message && (
        <div
          role="alert"
          className={`rounded-lg border px-3.5 py-2.5 text-sm ${
            state.ok
              ? "border-success/30 bg-success/10 text-success"
              : "border-warning/40 bg-warning/10 text-foreground"
          }`}
        >
          {state.message}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-foreground">
          Registered email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="owner@yourbusiness.in"
          className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-60 transition-colors"
      >
        {pending ? "Sending link..." : "Send reset link"}
      </button>
    </form>
  );
}
