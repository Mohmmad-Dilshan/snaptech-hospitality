"use client";

import { useState, useTransition } from "react";
import { Check, Copy, ExternalLink, Gift, Link2, Loader2, Save } from "lucide-react";
import { saveLoyaltyAndBioSettingsAction } from "@/modules/crm/actions";
import type { LoyaltyConfig, MainMenuOrderMode } from "@/modules/crm/loyalty";

export function LoyaltyBioSettingsCard({
  initialMode,
  initialLoyalty,
  migrationReady,
  publicMenuUrl,
}: Readonly<{
  initialMode: MainMenuOrderMode;
  initialLoyalty: LoyaltyConfig;
  migrationReady: boolean;
  publicMenuUrl?: string | null;
}>) {
  const [mode, setMode] = useState<MainMenuOrderMode>(initialMode);
  const [enabled, setEnabled] = useState(initialLoyalty.enabled);
  const [target, setTarget] = useState(String(initialLoyalty.targetOrders));
  const [reward, setReward] = useState(initialLoyalty.rewardLabel);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const handleCopyMenuUrl = async () => {
    if (!publicMenuUrl) return;
    try {
      await navigator.clipboard.writeText(publicMenuUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

  const handleSave = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveLoyaltyAndBioSettingsAction({
        mainMenuOrderMode: mode,
        loyaltyEnabled: enabled,
        loyaltyTargetOrders: Number(target) || 50,
        loyaltyRewardLabel: reward.trim() || "1 Free Coffee",
      });
      setFeedback({ ok: res.ok, text: res.message });
    });
  };

  return (
    <section className="surface-panel rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="text-sm font-bold text-foreground">
            Loyalty Rewards &amp; Public Menu Link
          </h2>
          <p className="text-xs text-muted">
            Share your clean menu URL in Instagram bio, WhatsApp &amp; Google — and reward repeat guests.
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={handleSave}
          className="btn-primary !h-9 !px-4 !text-xs disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          <span>Save Settings</span>
        </button>
      </div>

      {!migrationReady && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          Run <code className="font-mono font-bold">0016_bio_mode_and_loyalty.sql</code> in Supabase
          SQL Editor once to persist these controls. Safe defaults are active right now.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Main Menu / Instagram Bio Control */}
        <div className="rounded-xl border border-border bg-background/60 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Link2 className="h-4 w-4 text-primary" />
            <span>Your Clean Public Menu Link</span>
          </div>
          {publicMenuUrl && (
            <div className="flex items-center gap-1.5 rounded-xl border border-border bg-surface p-1.5 pl-3">
              <code className="min-w-0 flex-1 truncate font-mono text-[11px] font-semibold text-foreground">
                {publicMenuUrl}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyMenuUrl()}
                aria-label="Copy public menu link"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-primary-dark"
              >
                {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedUrl ? "Copied" : "Copy"}</span>
              </button>
              <a
                href={publicMenuUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open public menu link"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-foreground hover:bg-surface-subtle"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
          <p className="text-[11px] leading-relaxed text-muted">
            Table &amp; Room QRs always allow dine-in ordering. Choose what guests opening your shared
            menu link from home can do:
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode("view_only")}
              className={`rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                mode === "view_only"
                  ? "border-primary bg-primary-soft text-primary font-bold"
                  : "border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              <div>View Only (Safe for Bio)</div>
              <div className="mt-0.5 text-[10px] font-normal opacity-80">
                Browse menu &amp; offers — no remote orders.
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode("takeaway")}
              className={`rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                mode === "takeaway"
                  ? "border-primary bg-primary-soft text-primary font-bold"
                  : "border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              <div>Allow Takeaway Orders</div>
              <div className="mt-0.5 text-[10px] font-normal opacity-80">
                Name + phone mandatory. Tagged TAKEAWAY.
              </div>
            </button>
          </div>
        </div>

        {/* Customer Loyalty Rewards Control */}
        <div className="rounded-xl border border-border bg-background/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Gift className="h-4 w-4 text-primary" />
              <span>Loyalty Milestone Reward</span>
            </div>
            <button
              type="button"
              aria-pressed={enabled}
              onClick={() => setEnabled((v) => !v)}
              className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                enabled
                  ? "border-success/30 bg-success text-white"
                  : "border-border bg-surface text-muted"
              }`}
            >
              {enabled ? "ON" : "OFF"}
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="block space-y-1 text-[11px] font-semibold text-muted">
              <span>Orders Needed</span>
              <input
                type="number"
                min="2"
                max="500"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="input-field !bg-surface !py-2 !text-xs font-bold tabular-nums text-foreground"
              />
            </label>
            <label className="block space-y-1 text-[11px] font-semibold text-muted">
              <span>Free Reward</span>
              <input
                value={reward}
                maxLength={60}
                onChange={(e) => setReward(e.target.value)}
                placeholder="e.g. 1 Free Coffee"
                className="input-field !bg-surface !py-2 !text-xs font-semibold text-foreground"
              />
            </label>
          </div>

          <p className="text-[11px] text-muted">
            Tracked per guest mobile number (cancelled orders excluded). Unlocks appear in both
            Customer QR menu &amp; Guest list below.
          </p>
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
