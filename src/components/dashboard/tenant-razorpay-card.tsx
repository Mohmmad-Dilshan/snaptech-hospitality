"use client";

import { useState, useTransition } from "react";
import { Check, Copy, CreditCard, Lock, ShieldCheck, Unplug } from "lucide-react";
import {
  disconnectTenantRazorpayAction,
  saveTenantRazorpayConfigAction,
} from "@/modules/billing/actions";

interface TenantRazorpayCardProps {
  readonly globalFlagOn: boolean;
  readonly orgToggleOn: boolean;
  readonly connected: boolean;
  readonly keyIdPreview: string | null;
  readonly hasWebhookSecret: boolean;
  readonly migrationReady: boolean;
  readonly webhookUrl: string | null;
  readonly canManage: boolean;
}

function resolveBadge(
  globalFlagOn: boolean,
  orgToggleOn: boolean,
  connected: boolean,
): { label: string; className: string } {
  if (!globalFlagOn) {
    return { label: "Turned Off by Admin", className: "bg-surface-subtle text-muted" };
  }
  if (!orgToggleOn) {
    return { label: "Disabled for Venue", className: "bg-surface-subtle text-muted" };
  }
  if (connected) {
    return {
      label: "Your Razorpay Connected",
      className: "border border-success/25 bg-success/10 text-success",
    };
  }
  return {
    label: "Connect Your Razorpay",
    className: "border border-amber-200 bg-amber-50 text-amber-800",
  };
}

function getSubmitLabel(pending: boolean, connected: boolean): string {
  if (pending) return "Saving...";
  return connected ? "Update Keys" : "Connect Razorpay";
}

export function TenantRazorpayCard({
  globalFlagOn,
  orgToggleOn,
  connected,
  keyIdPreview,
  hasWebhookSecret,
  migrationReady,
  webhookUrl,
  canManage,
}: TenantRazorpayCardProps) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [pending, startTransition] = useTransition();

  const badge = resolveBadge(globalFlagOn, orgToggleOn, connected);
  const showForm = globalFlagOn && canManage && migrationReady;

  const copyWebhook = async () => {
    if (!webhookUrl) return;
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <section className="surface-panel space-y-4 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary-soft text-primary">
            <CreditCard className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">
              Direct Online Payments (Your Own Razorpay)
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Money settles <strong>100% directly into your own bank account</strong> — Snaptech never holds client funds.
            </p>
          </div>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}>
          {badge.label}
        </span>
      </div>

      {!globalFlagOn && (
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background/70 px-4 py-3 text-xs text-muted">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Online checkout is currently turned <strong>OFF</strong>. Collect Cash, UPI, or Card right at
            your counter and mark orders paid inside <strong>Live Orders</strong>. Whenever you want direct
            online payments into your own Razorpay account, ask Snaptech Admin to turn this ON.
          </span>
        </div>
      )}

      {globalFlagOn && !migrationReady && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
          Run <code>supabase/migrations/0013_tenant_razorpay_settings.sql</code> in Supabase to enable
          secure per-business Razorpay connections.
        </p>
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

      {connected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/25 bg-success/5 px-4 py-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-bold text-success">
              Connected Key: <span className="font-mono">{keyIdPreview}</span>
            </p>
            <p className="text-muted">
              Webhook secret: {hasWebhookSecret ? "Configured" : "Not added yet (recommended)"}
              {orgToggleOn ? " · Live on customer menu" : " · Waiting for Admin per-venue toggle"}
            </p>
          </div>
          {canManage && globalFlagOn && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await disconnectTenantRazorpayAction();
                  setFeedback({ ok: res.ok, text: res.message });
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-danger/25 bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/20 disabled:opacity-50"
            >
              <Unplug className="h-3.5 w-3.5" />
              <span>Disconnect</span>
            </button>
          )}
        </div>
      )}

      {showForm && (
        <form
          className="space-y-4 rounded-xl border border-border bg-background/50 p-4"
          action={(formData) => {
            startTransition(async () => {
              const res = await saveTenantRazorpayConfigAction(formData);
              setFeedback({ ok: res.ok, text: res.message });
            });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-foreground sm:col-span-2">
              <span>Your Razorpay Key ID</span>
              <input
                name="keyId"
                required
                placeholder="rzp_live_xxxxxxxxxxxxxx"
                className="input-field bg-surface font-mono !text-xs"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">
              <span>Your Razorpay Key Secret</span>
              <input
                name="keySecret"
                type="password"
                required
                placeholder="Enter secret (stored encrypted)"
                className="input-field bg-surface font-mono !text-xs"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">
              <span>Webhook Secret (Recommended)</span>
              <input
                name="webhookSecret"
                type="password"
                placeholder="From Razorpay Webhooks"
                className="input-field bg-surface font-mono !text-xs"
              />
            </label>
          </div>

          {webhookUrl && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-muted">
                Paste this unique Webhook URL in your Razorpay Dashboard (<span className="font-mono">payment.captured</span> / <span className="font-mono">order.paid</span>):
              </p>
              <div className="flex items-center gap-2">
                <code className="block min-w-0 flex-1 truncate rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                  {webhookUrl}
                </code>
                <button
                  type="button"
                  onClick={() => void copyWebhook()}
                  className="btn-secondary shrink-0 !p-2"
                  aria-label="Copy webhook URL"
                >
                  {copiedUrl ? (
                    <Check className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Encrypted with AES-256-GCM before saving. Never shown again.
            </span>
            <button type="submit" disabled={pending} className="btn-primary !h-9 !text-xs">
              <span>{getSubmitLabel(pending, connected)}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
