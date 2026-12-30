"use client";

import { useState, useTransition } from "react";
import { Clock, Lock, Sparkles } from "lucide-react";
import { PricingCycleCards } from "@/components/shared/pricing-cycle-cards";
import { requestPlanUpgradeAction } from "@/modules/subscriptions/actions";
import type {
  BillingCycle,
  PlanEntitlements,
} from "@/modules/subscriptions/entitlements";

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

  const requestPlan = (code: string, cycle: BillingCycle) => {
    setPendingCode(code);
    startTransition(async () => {
      const res = await requestPlanUpgradeAction(code, note, cycle);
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
            Current Plan:{" "}
            <span className="capitalize">{currentPlanCode.replaceAll("_", " ")}</span>
          </div>
          <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground">
            First 30 days free — save big on 3M, 6M &amp; 1-Year bundles.
          </h2>
          <p className="mt-1 text-sm text-muted">
            No card required. Pick 1 Month, 3 Months, 6 Months, or 1 Year anytime.
          </p>
        </div>

        {latestRequest && (
          <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              Latest Request:{" "}
              <span className="capitalize">
                {latestRequest.requestedPlanCode.replaceAll("_", " ")}
              </span>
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
              placeholder="e.g. Buying 3 months bundle for our main cafe"
              className="input-field !text-xs"
            />
          </label>
        </div>
      )}

      <PricingCycleCards
        plans={plans}
        mode="dashboard"
        currentPlanCode={currentPlanCode}
        canRequest={canRequest}
        upgradesEnabled={upgradesEnabled}
        pending={pending}
        pendingCode={pendingCode}
        onRequestPlan={requestPlan}
        defaultCycle="3m"
      />
    </div>
  );
}
