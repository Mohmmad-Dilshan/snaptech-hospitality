"use client";

import { useState, useTransition } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Power,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  reviewPlanUpgradeRequestAction,
  setPlatformFeatureFlagAction,
} from "@/modules/admin/controls";
import {
  PLATFORM_FEATURE_META,
  type PlatformFeatureFlagMap,
  type PlatformFeatureKey,
} from "@/modules/features/constants";

export interface UpgradeRequestRow {
  id: string;
  organizationId: string;
  organizationName: string;
  currentPlanCode: string;
  requestedPlanCode: string;
  status: string;
  note: string | null;
  createdAt: string;
}

interface FeatureFlagsPanelProps {
  readonly initialFlags: PlatformFeatureFlagMap;
  readonly migrationReady: boolean;
  readonly razorpayConfigured: boolean;
  readonly upgradeRequests: readonly UpgradeRequestRow[];
}

function getRequestBadgeClass(status: string): string {
  if (status === "approved") return "border-success/25 bg-success/10 text-success";
  if (status === "rejected") return "border-danger/25 bg-danger/10 text-danger";
  return "border-amber-200 bg-amber-50 text-amber-800";
}

function formatPlanLabel(code: string): string {
  return code.replaceAll("_", " ");
}

export function FeatureFlagsPanel({
  initialFlags,
  migrationReady,
  razorpayConfigured,
  upgradeRequests,
}: FeatureFlagsPanelProps) {
  const [flags, setFlags] = useState<PlatformFeatureFlagMap>(initialFlags);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const enabledCount = Object.values(flags).filter(Boolean).length;
  const pendingUpgrades = upgradeRequests.filter((r) => r.status === "pending").length;

  const handleToggle = (key: PlatformFeatureKey) => {
    const nextValue = !flags[key];
    setPendingKey(key);
    startTransition(async () => {
      const res = await setPlatformFeatureFlagAction(key, nextValue);
      if (res.ok) {
        setFlags((prev) => ({ ...prev, [key]: nextValue }));
      }
      setFeedback({ ok: res.ok, text: res.message });
      setPendingKey(null);
    });
  };

  const handleReview = (requestId: string, decision: "approved" | "rejected") => {
    setPendingKey(requestId);
    startTransition(async () => {
      const res = await reviewPlanUpgradeRequestAction(requestId, decision);
      setFeedback({ ok: res.ok, text: res.message });
      setPendingKey(null);
    });
  };

  return (
    <div className="space-y-6">
      {/* Status summary banner */}
      <div className="surface-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border-primary/15 bg-gradient-to-br from-surface via-[#f8fcfa] to-primary-soft/60 px-5 py-5 sm:px-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            Default Safe Mode: All OFF Until Enabled
          </div>
          <h2 className="mt-2 text-lg font-extrabold tracking-tight text-foreground">
            Master Feature Switches
          </h2>
          <p className="text-xs text-muted">
            Turn optional SaaS modules ON or OFF globally anytime. Every toggle is audit-logged.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-bold tabular-nums">
          <span className="rounded-xl border border-border bg-surface px-3 py-2 text-foreground">
            {enabledCount} / {PLATFORM_FEATURE_META.length} ON
          </span>
          <span className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
            {pendingUpgrades} Pending {pendingUpgrades === 1 ? "Upgrade" : "Upgrades"}
          </span>
        </div>
      </div>

      {!migrationReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-bold">Migration 0012 pending in Supabase</p>
            <p className="text-amber-800/90">
              All 4 optional modules are safely defaulted to <strong>OFF</strong>. Run{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                supabase/migrations/0012_admin_controls_and_features.sql
              </code>{" "}
              in Supabase SQL Editor to persist toggle changes and plan upgrade requests.
            </p>
          </div>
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

      {/* 4 Feature Toggle Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {PLATFORM_FEATURE_META.map((item) => {
          const isOn = flags[item.key];
          const busy = isPending && pendingKey === item.key;
          return (
            <div
              key={item.key}
              className={`surface-panel flex flex-col justify-between gap-4 rounded-2xl p-5 transition-colors ${
                isOn ? "border-success/35 bg-success/[0.02]" : "border-border"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">{item.label}</h3>
                    <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                      {item.area}
                      <ArrowUpRight className="h-3 w-3" />
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      isOn
                        ? "border-success/25 bg-success/10 text-success"
                        : "border-border bg-surface-subtle text-muted"
                    }`}
                  >
                    {isOn ? "ON" : "OFF"}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-muted">{item.description}</p>

                {item.key === "online_payments" && (
                  <p className="text-[11px] font-medium text-muted">
                    Razorpay keys:{" "}
                    <span className={razorpayConfigured ? "font-bold text-success" : "font-bold text-amber-700"}>
                      {razorpayConfigured ? "Configured on server" : "Not added yet (env vars pending)"}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border/70 pt-3">
                <span className="font-mono text-[11px] text-muted">{item.key}</span>
                <button
                  type="button"
                  disabled={busy || (isPending && pendingKey !== null)}
                  onClick={() => handleToggle(item.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors disabled:opacity-50 ${
                    isOn
                      ? "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                      : "border-success/25 bg-success/10 text-success hover:bg-success/20"
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {isOn ? "Turn OFF" : "Turn ON"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Plan Upgrade Approval Queue */}
      <section className="surface-panel space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-foreground">Plan Upgrade Requests</h2>
            <p className="mt-0.5 text-xs text-muted">
              Approve requests from businesses to instantly upgrade their workspace plan.
            </p>
          </div>
          <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-[11px] font-semibold text-muted tabular-nums">
            {upgradeRequests.length} total
          </span>
        </div>

        {upgradeRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-background/50 py-8 text-center text-xs text-muted">
            No plan upgrade requests yet. When you turn ON Self-Service Plan Upgrades, business requests appear here.
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {upgradeRequests.map((req) => {
              const isReqPending = req.status === "pending";
              const busy = isPending && pendingKey === req.id;
              return (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 bg-surface p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-foreground">
                        {req.organizationName}
                      </p>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${getRequestBadgeClass(req.status)}`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted capitalize">
                      {formatPlanLabel(req.currentPlanCode)} →{" "}
                      <strong className="text-foreground">
                        {formatPlanLabel(req.requestedPlanCode)}
                      </strong>{" "}
                      · <span className="font-mono text-[11px]">{req.createdAt.slice(0, 10)}</span>
                    </p>
                    {req.note && (
                      <p className="text-[11px] italic text-muted">&ldquo;{req.note}&rdquo;</p>
                    )}
                  </div>

                  {isReqPending && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReview(req.id, "approved")}
                        className="inline-flex items-center gap-1 rounded-xl border border-success/25 bg-success/10 px-3 py-1.5 text-xs font-bold text-success transition-colors hover:bg-success/20 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReview(req.id, "rejected")}
                        className="inline-flex items-center gap-1 rounded-xl border border-danger/25 bg-danger/10 px-3 py-1.5 text-xs font-bold text-danger transition-colors hover:bg-danger/20 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
