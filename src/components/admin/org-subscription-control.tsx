"use client";

import { useState, useTransition } from "react";
import { CalendarClock, CheckCircle2, Clock, Loader2, Plus, Sparkles } from "lucide-react";
import {
  activateOrganizationPaidAction,
  extendOrganizationTrialAction,
  setOrganizationExpiryDateAction,
} from "@/modules/admin/subscription-actions";
import {
  VALID_PLAN_CODES,
  type ValidPlanCode,
} from "@/modules/features/constants";
import type { BillingCycle } from "@/modules/subscriptions/entitlements";
import type { OrgSubscriptionLifecycle } from "@/modules/subscriptions/lifecycle";
import { BILLING_CYCLES } from "@/modules/subscriptions/plan-utils";

function toneBadgeClass(tone: OrgSubscriptionLifecycle["tone"]): string {
  if (tone === "success") return "border-success/25 bg-success/10 text-success";
  if (tone === "warning") return "border-amber-200 bg-amber-50 text-amber-800";
  if (tone === "danger") return "border-danger/25 bg-danger/10 text-danger";
  return "border-primary/25 bg-primary-soft text-primary";
}

function toneBarClass(tone: OrgSubscriptionLifecycle["tone"]): string {
  if (tone === "success") return "bg-success";
  if (tone === "warning") return "bg-amber-500";
  if (tone === "danger") return "bg-danger";
  return "bg-primary";
}

export function OrgSubscriptionControlCard({
  organizationId,
  initialPlanCode,
  initialLifecycle,
  onUpdated,
}: Readonly<{
  organizationId: string;
  initialPlanCode: string;
  initialLifecycle: OrgSubscriptionLifecycle;
  onUpdated?: (nextPlanCode: string, nextLifecycle: OrgSubscriptionLifecycle) => void;
}>) {
  const [lifecycle, setLifecycle] = useState(initialLifecycle);
  const [planCode, setPlanCode] = useState<ValidPlanCode>(
    (VALID_PLAN_CODES as readonly string[]).includes(initialPlanCode) &&
      initialPlanCode !== "free"
      ? (initialPlanCode as ValidPlanCode)
      : "starter",
  );
  const [cycle, setCycle] = useState<BillingCycle>("3m");
  const [customDate, setCustomDate] = useState(initialLifecycle.endsAt.slice(0, 10));
  const [customMode, setCustomMode] = useState<"trialing" | "active">(
    initialLifecycle.isPaidActive ? "active" : "trialing",
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const applyResult = (
    res: { ok: boolean; message: string; lifecycle?: OrgSubscriptionLifecycle; planCode?: string },
  ) => {
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok && res.lifecycle) {
      setLifecycle(res.lifecycle);
      setCustomDate(res.lifecycle.endsAt.slice(0, 10));
      setCustomMode(res.lifecycle.isPaidActive ? "active" : "trialing");
      onUpdated?.(res.planCode ?? initialPlanCode, res.lifecycle);
    }
    setPendingKey(null);
  };

  const handleExtend = (days: number) => {
    setPendingKey(`ext-${days}`);
    setFeedback(null);
    startTransition(async () => {
      const res = await extendOrganizationTrialAction(organizationId, days);
      applyResult(res);
    });
  };

  const handleActivatePaid = () => {
    setPendingKey("activate");
    setFeedback(null);
    startTransition(async () => {
      const res = await activateOrganizationPaidAction(organizationId, planCode, cycle);
      applyResult(res);
    });
  };

  const handleSaveCustomDate = () => {
    setPendingKey("custom");
    setFeedback(null);
    startTransition(async () => {
      const res = await setOrganizationExpiryDateAction(
        organizationId,
        customMode,
        customDate,
      );
      applyResult(res);
    });
  };

  return (
    <section className="surface-panel rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">
              Trial &amp; Plan Expiry Control
            </h3>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${toneBadgeClass(lifecycle.tone)}`}
            >
              {lifecycle.badgeLabel}
            </span>
          </div>
          <p className="text-xs text-muted">
            {lifecycle.state === "expired" ? "Ended" : "Valid till"}{" "}
            <strong className="text-foreground">{lifecycle.formattedEndDate}</strong> ·{" "}
            {lifecycle.isCustom ? "Admin-managed date" : "Auto 30 days from signup"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => handleExtend(7)}
            className="btn-secondary !h-8 !px-3 !text-xs disabled:opacity-50"
          >
            {pendingKey === "ext-7" ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Plus className="h-3 w-3" />
            )}
            <span>+7d Trial</span>
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => handleExtend(30)}
            className="btn-secondary !h-8 !px-3 !text-xs disabled:opacity-50"
          >
            {pendingKey === "ext-30" ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Sparkles className="h-3 w-3 text-primary" />
            )}
            <span>+30d Trial</span>
          </button>
        </div>
      </div>

      {/* Countdown progress bar */}
      <div className="space-y-1">
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
          <div
            className={`h-full rounded-full transition-all ${toneBarClass(lifecycle.tone)}`}
            style={{ width: `${lifecycle.progressPercent}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-semibold text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {lifecycle.isPaidActive ? "Paid Cycle" : "Free Trial"}
          </span>
          <span className="tabular-nums">
            {lifecycle.daysRemaining > 0
              ? `${lifecycle.daysRemaining} days left`
              : `${lifecycle.daysOverdue} days overdue`}
          </span>
        </div>
      </div>

      {/* Activate Paid Bundle Row */}
      <div className="grid gap-3 rounded-xl border border-border bg-background/60 p-3 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-foreground">
            Activate Paid Plan
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={planCode}
              aria-label="Paid plan to activate"
              onChange={(e) => setPlanCode(e.target.value as ValidPlanCode)}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold capitalize text-foreground outline-none focus:border-primary"
            >
              {VALID_PLAN_CODES.filter((c) => c !== "free").map((code) => (
                <option key={code} value={code}>
                  {code.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            <select
              value={cycle}
              aria-label="Billing cycle"
              onChange={(e) => setCycle(e.target.value as BillingCycle)}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-primary"
            >
              {BILLING_CYCLES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={pending}
              onClick={handleActivatePaid}
              className="btn-primary !h-8 !px-3.5 !text-xs disabled:opacity-50"
            >
              {pendingKey === "activate" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>Activate</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-foreground">
            Set Custom Expiry Date
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={customMode}
              aria-label="Expiry mode"
              onChange={(e) => setCustomMode(e.target.value as "trialing" | "active")}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-primary"
            >
              <option value="trialing">Trial</option>
              <option value="active">Paid</option>
            </select>
            <input
              type="date"
              value={customDate}
              aria-label="Custom expiry date"
              onChange={(e) => setCustomDate(e.target.value)}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-primary"
            />
            <button
              type="button"
              disabled={pending}
              onClick={handleSaveCustomDate}
              className="btn-secondary !h-8 !px-3.5 !text-xs disabled:opacity-50"
            >
              {pendingKey === "custom" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              <span>Save Date</span>
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <output
          className={`block rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </output>
      )}
    </section>
  );
}
