"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Check, Loader2, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { setPlatformFeatureFlagAction } from "@/modules/admin/controls";
import {
  resetSubscriptionPlanAction,
  updateSubscriptionPlanAction,
} from "@/modules/admin/plan-actions";
import {
  ALL_PLAN_MODULES,
  computeCyclePricing,
  type ManagedPlanDefinition,
} from "@/modules/subscriptions/plan-utils";
import { formatINR } from "@/lib/money";

interface PlanDraft {
  code: string;
  name: string;
  trialDays: string;
  monthlyPriceRupees: string;
  price3mRupees: string;
  price6mRupees: string;
  price12mRupees: string;
  maxOutlets: string;
  maxStaff: string;
  maxQrCodes: string;
  isActive: boolean;
  modules: string[];
}

function toDraft(plan: ManagedPlanDefinition): PlanDraft {
  return {
    code: plan.code,
    name: plan.name,
    trialDays: String(plan.trialDays),
    monthlyPriceRupees: String(plan.monthlyPriceMinorUnits / 100),
    price3mRupees: String(plan.price3mMinorUnits / 100),
    price6mRupees: String(plan.price6mMinorUnits / 100),
    price12mRupees: String(plan.price12mMinorUnits / 100),
    maxOutlets: String(plan.maxOutlets),
    maxStaff: String(plan.maxStaff),
    maxQrCodes: String(plan.maxQrCodes),
    isActive: plan.isActive,
    modules: [...plan.modules],
  };
}

function noticeTone(ok: boolean): string {
  return ok
    ? "border-success/25 bg-success/10 text-success"
    : "border-danger/25 bg-danger/10 text-danger";
}

function formatSavingsHint(
  draft: PlanDraft,
  cycle: "3m" | "6m" | "12m",
): string | null {
  const monthly = Number(draft.monthlyPriceRupees) || 0;
  if (monthly <= 0) return "Free plan";
  const summary = computeCyclePricing(
    {
      monthlyPriceMinorUnits: Math.round(monthly * 100),
      price3mMinorUnits: Math.round((Number(draft.price3mRupees) || 0) * 100),
      price6mMinorUnits: Math.round((Number(draft.price6mRupees) || 0) * 100),
      price12mMinorUnits: Math.round((Number(draft.price12mRupees) || 0) * 100),
    },
    cycle,
  );
  const perMo = formatINR(summary.effectiveMonthlyMinorUnits).replace(".00", "");
  if (summary.hasDiscount) {
    const saved = formatINR(summary.savingsMinorUnits).replace(".00", "");
    return `Save ${saved} (${summary.discountPercent}% OFF) · ${perMo}/mo`;
  }
  return `No discount · ${perMo}/mo`;
}

function PlanEditorCard({
  initialPlan,
  busy,
  migrationReady,
  onSave,
  onReset,
}: Readonly<{
  initialPlan: ManagedPlanDefinition;
  busy: boolean;
  migrationReady: boolean;
  onSave: (draft: PlanDraft) => void;
  onReset: (code: string) => void;
}>) {
  const [draft, setDraft] = useState<PlanDraft>(() => toDraft(initialPlan));

  const toggleModule = (modKey: string) => {
    setDraft((prev) => {
      const exists = prev.modules.includes(modKey);
      const nextModules = exists
        ? prev.modules.filter((m) => m !== modKey)
        : [...prev.modules, modKey];
      return { ...prev, modules: nextModules };
    });
  };

  const hint3m = formatSavingsHint(draft, "3m");
  const hint6m = formatSavingsHint(draft, "6m");
  const hint12m = formatSavingsHint(draft, "12m");

  return (
    <section className="surface-panel rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-foreground">{draft.name || initialPlan.name}</h3>
            <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-[10px] font-semibold text-muted">
              {draft.code}
            </span>
          </div>
          <p className="text-[11px] text-muted">
            Updates live on Landing Page, Business Subscription &amp; Admin MRR
          </p>
        </div>

        <button
          type="button"
          disabled={busy || !migrationReady}
          aria-pressed={draft.isActive}
          onClick={() => setDraft((prev) => ({ ...prev, isActive: !prev.isActive }))}
          className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors disabled:opacity-50 ${
            draft.isActive
              ? "border-success/25 bg-success/10 text-success"
              : "border-border bg-surface-subtle text-muted"
          }`}
        >
          {draft.isActive ? "Visible" : "Hidden"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-[11px] font-semibold text-muted">
          <span>Plan Name</span>
          <input
            value={draft.name}
            maxLength={50}
            onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
            className="input-field !py-2 !text-xs font-semibold text-foreground"
          />
        </label>
        <label className="block space-y-1 text-[11px] font-semibold text-muted">
          <span>Free Trial (Days)</span>
          <input
            type="number"
            min="0"
            max="365"
            step="1"
            value={draft.trialDays}
            onChange={(e) => setDraft((p) => ({ ...p, trialDays: e.target.value }))}
            className="input-field !py-2 !text-xs font-bold tabular-nums text-foreground"
          />
        </label>
      </div>

      {/* Multi-cycle bundle pricing editor */}
      <div className="rounded-xl border border-border bg-background/60 p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-foreground">
            Multi-Month Bundle Pricing (₹ INR)
          </p>
          <span className="text-[10px] font-medium text-muted">
            Discount % auto-calculates live
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className="block space-y-1 text-[11px] font-semibold text-muted">
            <span>1 Month Price (₹)</span>
            <input
              type="number"
              min="0"
              max="500000"
              step="1"
              value={draft.monthlyPriceRupees}
              onChange={(e) => setDraft((p) => ({ ...p, monthlyPriceRupees: e.target.value }))}
              className="input-field !py-2 !text-xs font-bold tabular-nums text-foreground"
            />
            <span className="block text-[10px] font-medium text-muted">Base monthly rate</span>
          </label>

          <label className="block space-y-1 text-[11px] font-semibold text-muted">
            <span>3 Months Bundle (₹)</span>
            <input
              type="number"
              min="0"
              max="2000000"
              step="1"
              value={draft.price3mRupees}
              onChange={(e) => setDraft((p) => ({ ...p, price3mRupees: e.target.value }))}
              className="input-field !py-2 !text-xs font-bold tabular-nums text-foreground"
            />
            <span className="block text-[10px] font-semibold text-success">{hint3m}</span>
          </label>

          <label className="block space-y-1 text-[11px] font-semibold text-muted">
            <span>6 Months Bundle (₹)</span>
            <input
              type="number"
              min="0"
              max="4000000"
              step="1"
              value={draft.price6mRupees}
              onChange={(e) => setDraft((p) => ({ ...p, price6mRupees: e.target.value }))}
              className="input-field !py-2 !text-xs font-bold tabular-nums text-foreground"
            />
            <span className="block text-[10px] font-semibold text-success">{hint6m}</span>
          </label>

          <label className="block space-y-1 text-[11px] font-semibold text-muted">
            <span>1 Year / 12 Months (₹)</span>
            <input
              type="number"
              min="0"
              max="8000000"
              step="1"
              value={draft.price12mRupees}
              onChange={(e) => setDraft((p) => ({ ...p, price12mRupees: e.target.value }))}
              className="input-field !py-2 !text-xs font-bold tabular-nums text-foreground"
            />
            <span className="block text-[10px] font-semibold text-success">{hint12m}</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <label className="block space-y-1 text-[11px] font-semibold text-muted">
          <span>Max Outlets</span>
          <input
            type="number"
            min="1"
            max="1000"
            value={draft.maxOutlets}
            onChange={(e) => setDraft((p) => ({ ...p, maxOutlets: e.target.value }))}
            className="input-field !py-2 !text-xs tabular-nums text-foreground"
          />
        </label>
        <label className="block space-y-1 text-[11px] font-semibold text-muted">
          <span>Max Staff</span>
          <input
            type="number"
            min="1"
            max="5000"
            value={draft.maxStaff}
            onChange={(e) => setDraft((p) => ({ ...p, maxStaff: e.target.value }))}
            className="input-field !py-2 !text-xs tabular-nums text-foreground"
          />
        </label>
        <label className="block space-y-1 text-[11px] font-semibold text-muted">
          <span>Max QR</span>
          <input
            type="number"
            min="1"
            max="50000"
            value={draft.maxQrCodes}
            onChange={(e) => setDraft((p) => ({ ...p, maxQrCodes: e.target.value }))}
            className="input-field !py-2 !text-xs tabular-nums text-foreground"
          />
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-semibold text-muted">
          Included Modules ({draft.modules.length}/{ALL_PLAN_MODULES.length})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_PLAN_MODULES.map((mod) => {
            const active = draft.modules.includes(mod.key);
            return (
              <button
                key={mod.key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleModule(mod.key)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-background text-muted hover:text-foreground"
                }`}
              >
                {active && <Check className="h-3 w-3" />}
                <span>{mod.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <button
          type="button"
          disabled={busy || !migrationReady}
          onClick={() => onReset(draft.code)}
          className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-muted hover:text-foreground disabled:opacity-50"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset Default</span>
        </button>

        <button
          type="button"
          disabled={busy || !migrationReady}
          onClick={() => onSave(draft)}
          className="btn-primary !h-9 !px-4 !text-xs disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          <span>Save Plan</span>
        </button>
      </div>
    </section>
  );
}

export function PlansManagerView({
  initialPlans,
  migrationReady,
  cyclesReady = true,
  initialEnforceLimits,
}: Readonly<{
  initialPlans: readonly ManagedPlanDefinition[];
  migrationReady: boolean;
  cyclesReady?: boolean;
  initialEnforceLimits: boolean;
}>) {
  const [plans, setPlans] = useState<ManagedPlanDefinition[]>([...initialPlans]);
  const [enforceLimits, setEnforceLimits] = useState(initialEnforceLimits);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const toggleEnforcement = () => {
    const next = !enforceLimits;
    setPendingKey("enforce");
    setFeedback(null);
    startTransition(async () => {
      const res = await setPlatformFeatureFlagAction("enforce_plan_limits", next);
      if (res.ok) setEnforceLimits(next);
      setFeedback({ ok: res.ok, text: res.message });
      setPendingKey(null);
    });
  };

  const handleSavePlan = (draft: PlanDraft) => {
    setPendingKey(draft.code);
    setFeedback(null);
    startTransition(async () => {
      const res = await updateSubscriptionPlanAction({
        code: draft.code,
        name: draft.name,
        trialDays: Number(draft.trialDays),
        monthlyPriceRupees: Number(draft.monthlyPriceRupees),
        price3mRupees: Number(draft.price3mRupees),
        price6mRupees: Number(draft.price6mRupees),
        price12mRupees: Number(draft.price12mRupees),
        maxOutlets: Number(draft.maxOutlets),
        maxStaff: Number(draft.maxStaff),
        maxQrCodes: Number(draft.maxQrCodes),
        isActive: draft.isActive,
        modules: draft.modules,
      });
      setPendingKey(null);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) {
        setPlans((prev) =>
          prev.map((p) =>
            p.code === draft.code
              ? {
                  ...p,
                  name: draft.name,
                  trialDays: Number(draft.trialDays),
                  monthlyPriceMinorUnits: Math.round(Number(draft.monthlyPriceRupees) * 100),
                  price3mMinorUnits: Math.round(Number(draft.price3mRupees) * 100),
                  price6mMinorUnits: Math.round(Number(draft.price6mRupees) * 100),
                  price12mMinorUnits: Math.round(Number(draft.price12mRupees) * 100),
                  maxOutlets: Number(draft.maxOutlets),
                  maxStaff: Number(draft.maxStaff),
                  maxQrCodes: Number(draft.maxQrCodes),
                  isActive: draft.isActive,
                  modules: [...draft.modules],
                }
              : p,
          ),
        );
      }
    });
  };

  const handleResetPlan = (code: string) => {
    setPendingKey(code);
    setFeedback(null);
    startTransition(async () => {
      const res = await resetSubscriptionPlanAction(code);
      setPendingKey(null);
      setFeedback({ ok: res.ok, text: res.message });
    });
  };

  return (
    <div className="space-y-5">
      {(!migrationReady || !cyclesReady) && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-bold">Run SQL Migrations to Save Changes</p>
            <p>
              Execute{" "}
              <code className="font-mono font-semibold">0014_dynamic_plans_and_enforcement.sql</code>{" "}
              and{" "}
              <code className="font-mono font-semibold">0015_billing_cycles_and_combos.sql</code>{" "}
              in Supabase SQL Editor once to save custom 1M / 3M / 6M / 1Y bundle prices &amp; trial days.
            </p>
          </div>
        </div>
      )}

      {/* Global Enforcement Switch */}
      <div className="surface-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Server-Side Plan Limit Enforcement
            </h2>
            <p className="mt-0.5 max-w-xl text-xs text-muted">
              Keep <strong>OFF</strong> while running 30-day free trials or demos. When turned{" "}
              <strong>ON</strong>, businesses exceeding their assigned plan&apos;s QR code or staff
              quota are automatically prompted to upgrade.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={pending && pendingKey === "enforce"}
          aria-pressed={enforceLimits}
          onClick={toggleEnforcement}
          className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors disabled:opacity-50 ${
            enforceLimits
              ? "border-success/30 bg-success text-white"
              : "border-border bg-surface-subtle text-foreground hover:bg-background"
          }`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${enforceLimits ? "bg-white" : "bg-muted"}`}
          />
          <span>{enforceLimits ? "Limits ON (Enforced)" : "Limits OFF (Trial Mode)"}</span>
        </button>
      </div>

      {feedback && (
        <output
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-semibold ${noticeTone(feedback.ok)}`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-bold underline underline-offset-2"
          >
            Dismiss
          </button>
        </output>
      )}

      {/* Editable Plans Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {plans.map((plan) => (
          <PlanEditorCard
            key={`${plan.code}-${plan.monthlyPriceMinorUnits}-${plan.price3mMinorUnits}-${plan.trialDays}-${plan.isActive}`}
            initialPlan={plan}
            busy={pending && pendingKey === plan.code}
            migrationReady={migrationReady}
            onSave={handleSavePlan}
            onReset={handleResetPlan}
          />
        ))}
      </div>
    </div>
  );
}
