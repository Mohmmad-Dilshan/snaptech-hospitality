"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { registerAction, type AuthActionResult } from "@/modules/auth/actions";

const initialState: AuthActionResult | null = null;

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="space-y-4">
      {state?.message && (
        <div
          role="alert"
          className={`rounded-xl border px-3.5 py-2.5 text-sm ${
            state.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-warning/30 bg-warning/10 text-foreground"
          }`}
        >
          {state.message}
        </div>
      )}

      <div>
        <label htmlFor="fullName" className="block text-xs font-semibold text-foreground">
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          placeholder="Your full name"
          className="input-field mt-1.5"
        />
        {state?.fieldErrors?.fullName && (
          <p className="mt-1 text-xs text-danger">{state.fieldErrors.fullName[0]}</p>
        )}
      </div>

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
        <label htmlFor="password" className="block text-xs font-semibold text-foreground">
          Password
        </label>
        <div className="relative mt-1.5">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            placeholder="Create a strong password"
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
        <p className="mt-1.5 text-[11px] text-muted">
          Minimum 8 characters, including an uppercase letter and a number.
        </p>
        {state?.fieldErrors?.password && (
          <p className="mt-1 text-xs text-danger">{state.fieldErrors.password[0]}</p>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full mt-2">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending ? "Creating account..." : "Start 30-day free trial"}
      </button>
    </form>
  );
}
