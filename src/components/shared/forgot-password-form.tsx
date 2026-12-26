"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { forgotPasswordAction, type AuthActionResult } from "@/modules/auth/actions";

const initialState: AuthActionResult | null = null;

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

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
        <label htmlFor="email" className="block text-xs font-semibold text-foreground">
          Registered email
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
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full mt-2">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending ? "Sending link..." : "Send reset link"}
      </button>
    </form>
  );
}
