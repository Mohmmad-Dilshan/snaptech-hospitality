"use client";

import { useActionState } from "react";
import { registerAction, type AuthActionResult } from "@/modules/auth/actions";

const initialState: AuthActionResult | null = null;

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);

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
        <label htmlFor="fullName" className="block text-sm font-medium text-foreground">
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          placeholder="Your full name"
          className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary"
        />
        {state?.fieldErrors?.fullName && (
          <p className="mt-1 text-xs text-danger">{state.fieldErrors.fullName[0]}</p>
        )}
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-foreground">
          Work email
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
        {state?.fieldErrors?.email && (
          <p className="mt-1 text-xs text-danger">{state.fieldErrors.email[0]}</p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-foreground">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary"
        />
        <p className="mt-1 text-xs text-muted">Minimum 8 characters, with an uppercase letter and number.</p>
        {state?.fieldErrors?.password && (
          <p className="mt-1 text-xs text-danger">{state.fieldErrors.password[0]}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-60 transition-colors"
      >
        {pending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
