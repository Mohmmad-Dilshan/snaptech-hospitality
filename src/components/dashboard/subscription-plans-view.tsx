"use client";

import { useState, useTransition } from "react";
import { Check, Clock, Lock, Sparkles } from "lucide-react";
import { formatINR } from "@/lib/money";
import { requestPlanUpgradeAction } from "@/modules/subscriptions/actions";
import type { PlanEntitlements } from "@/modules/subscriptions/entitlements";

export interface LatestUpgradeRequest {
  requestedPlanCode: string;
  status: string;
  createdAt: string;
}

export function SubscriptionPlansView({
  currentPlanCode,
  upgradesEnabled,
  canRequest,
  latestRequest,
  plans,
}: Readonly<{
  currentPlanCode: string;
  upgradesEnabled: boolean;
  canRequest: boolean;
  latestRequest: LatestUpgradeRequest | null;
  plans: readonly PlanEntitlements[];
}>) {
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const requestPlan = (code: string) => {
    setPendingCode(code);
    startTransition(async () => {
      const res = await requestPlanUpgradeAction(code, note);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) setNote("");
      setPendingCode(null);
    });
  };

  return (
    <div className="space-y-6">
      <div className="surface-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border-primary/20 bg-primary-soft/40 p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5" />
            Current Plan: <span className="capitalize">{currentPlanCode.replaceAll("_", " ")}</span>
          </div>
          <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground">
            First 30 days free with all features unlocked.
          </h2>
          <p className="mt-1 text-sm text-muted">
            No card required. Request a plan upgrade anytime once enabled by Snaptech Admin.
          </p>
        </div>

        {latestRequest && (
          <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              Latest Request:{" "}
              <span className="capitalize">{latestRequest.requestedPlanCode.replaceAll("_", " ")}</span>
            </div>
            <p className="mt-0.5 capitalize text-muted">
              Status: <strong className="text-foreground">{latestRequest.status}</strong> ·{" "}
              {latestRequest.createdAt.slice(0, 10)}
            </p>
          </div>
        )}
      </div>

      {!upgradesEnabled && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface-subtle/70 px-4 py-3 text-xs font-medium text-muted">
          <Lock className="h-4 w-4 shrink-0" />
          Self-service plan upgrades are currently turned off by Snaptech Admin.
        </div>
      )}

      {feedback && (
        <output
          className={`block rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </output>
      )}

      {upgradesEnabled && canRequest && (
        <div className="surface-panel rounded-2xl p-4">
          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Optional note for Snaptech team</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              placeholder="e.g. Adding 2 more outlets next month"
              className="input-field !text-xs"
            />
          </label>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const featured = plan.code === "professional";
          const isCurrent = plan.code === currentPlanCode;
          const busy = pending && pendingCode === plan.code;
          return (
            <div
              key={plan.code}
              className={`flex flex-col justify-between gap-5 rounded-2xl border p-5 ${
                featured
                  ? "border-primary bg-admin-bg text-white shadow-lg"
                  : "border-border bg-surface text-foreground"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold">{plan.name}</h3>
                  {featured && (
                    <span className="rounded-full bg-[#0071e3]/25 px-2 py-0.5 text-[10px] font-semibold uppercase text-sky-300">
                      Popular
                    </span>
                  )}
                </div>
                <p className="mt-3 text-2xl font-extrabold tabular-nums">
                  {formatINR(plan.monthlyPriceMinorUnits).replace(".00", "")}
                  <span className={`ml-1 text-xs font-normal ${featured ? "text-white/60" : "text-muted"}`}>
                    /mo
                  </span>
                </p>
                <p className={`mt-1 text-[11px] font-semibold ${featured ? "text-sky-300" : "text-primary"}`}>
                  {isCurrent ? "Active on your venue" : "First 30 days free"}
                </p>
                <ul className={`mt-4 space-y-2 text-xs ${featured ? "text-white/80" : "text-muted"}`}>
                  <li className="flex items-center gap-2">
                    <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-sky-400" : "text-primary"}`} />
                    Up to {plan.maxOutlets} {plan.maxOutlets === 1 ? "outlet" : "outlets"}
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-sky-400" : "text-primary"}`} />
                    Up to {plan.maxStaff} staff accounts
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-sky-400" : "text-primary"}`} />
                    Up to {plan.maxQrCodes} QR codes
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-sky-400" : "text-primary"}`} />
                    {plan.modules.length} modules included
                  </li>
                </ul>
              </div>

              {upgradesEnabled && canRequest && !isCurrent && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => requestPlan(plan.code)}
                  className={`h-9 w-full rounded-xl text-xs font-bold transition-colors disabled:opacity-50 ${
                    featured
                      ? "bg-[#0071e3] text-white hover:bg-[#005bb5]"
                      : "bg-primary text-white hover:bg-primary/90"
                  }`}
                >
                  {busy ? "Sending..." : `Request ${plan.name}`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
