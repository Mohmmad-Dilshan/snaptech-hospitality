"use client";

import { useCallback, useEffect, useState } from "react";
import { Gift, Loader2, Sparkles } from "lucide-react";
import {
  normalizePhoneKey,
  type LoyaltyConfig,
  type LoyaltyProgress,
} from "@/modules/crm/loyalty";

function getLoyaltySubtitle(
  config: LoyaltyConfig,
  progress: LoyaltyProgress | null,
): string {
  if (!progress) {
    return `Complete ${config.targetOrders} orders & get ${config.rewardLabel} free`;
  }
  if (progress.unlocked) {
    return `${progress.availableRewards}× ready to claim! Show this screen at the counter.`;
  }
  if (progress.redeemedCount > 0) {
    const noun = progress.redeemedCount === 1 ? "reward" : "rewards";
    return `${progress.redeemedCount} ${noun} claimed · ${progress.remainingOrders} more orders for next`;
  }
  return `${progress.orderCount} / ${progress.targetOrders} orders done · ${progress.remainingOrders} more to unlock`;
}

export function LoyaltyProgressCard({
  token,
  config,
  savedPhone,
  onPhoneSaved,
}: Readonly<{
  token: string;
  config: LoyaltyConfig;
  savedPhone: string;
  onPhoneSaved: (phone: string) => void;
}>) {
  const [phoneInput, setPhoneInput] = useState(savedPhone);
  const [progress, setProgress] = useState<LoyaltyProgress | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProgress = useCallback(
    async (rawPhone: string) => {
      const clean = normalizePhoneKey(rawPhone);
      if (!clean) {
        setError("Enter a valid 10-digit mobile number.");
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ token, phone: clean });
        const res = await fetch(`/api/customer/loyalty?${qs.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data?.error?.message ?? "Could not check rewards right now.");
          return;
        }
        onPhoneSaved(clean);
        if (data?.enabled && data?.progress) {
          setProgress(data.progress as LoyaltyProgress);
        }
      } catch {
        setError("Network error while checking your orders.");
      } finally {
        setLoading(false);
      }
    },
    [token, onPhoneSaved],
  );

  useEffect(() => {
    const clean = normalizePhoneKey(savedPhone);
    if (!config.enabled || !clean) return;
    let cancelled = false;
    const qs = new URLSearchParams({ token, phone: clean });
    fetch(`/api/customer/loyalty?${qs.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.enabled || !data?.progress) return;
        setProgress(data.progress as LoyaltyProgress);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [config.enabled, savedPhone, token]);

  if (!config.enabled) return null;

  const subtitle = getLoyaltySubtitle(config, progress);

  return (
    <section
      className={`rounded-2xl border p-4 space-y-2.5 ${
        progress?.unlocked
          ? "border-success/30 bg-success/10"
          : "border-primary/20 bg-primary-soft/60"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              progress?.unlocked
                ? "bg-success text-white"
                : "bg-primary text-white"
            }`}
          >
            {progress?.unlocked ? (
              <Sparkles className="h-4 w-4" />
            ) : (
              <Gift className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-foreground">
              {progress?.unlocked
                ? `${config.rewardLabel} Unlocked!`
                : `Free Reward: ${config.rewardLabel}`}
            </p>
            <p className="text-[11px] text-muted">{subtitle}</p>
          </div>
        </div>
        {progress && (
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
              progress.unlocked
                ? "bg-success text-white"
                : "bg-surface text-primary border border-primary/20"
            }`}
          >
            {progress.orderCount}/{(progress.redeemedCount + 1) * progress.targetOrders}
          </span>
        )}
      </div>

      {progress && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
          <div
            className={`h-full rounded-full transition-all ${
              progress.unlocked ? "bg-success" : "bg-primary"
            }`}
            style={{ width: `${progress.progressPercent}%` }}
          />
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void fetchProgress(phoneInput);
        }}
        className="flex items-center gap-2"
      >
        <input
          type="tel"
          inputMode="numeric"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          placeholder="Enter 10-digit mobile to track"
          className="input-field !bg-surface !py-1.5 !text-xs flex-1"
        />
        <button
          type="submit"
          disabled={loading}
          className="btn-primary !h-8 shrink-0 !px-3 !text-xs disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Check"}
        </button>
      </form>

      {error && <p className="text-[11px] font-semibold text-danger">{error}</p>}
    </section>
  );
}
