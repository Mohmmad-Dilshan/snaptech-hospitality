"use client";

import { useState, useTransition } from "react";
import {
  CheckCircle2,
  Gift,
  KeyRound,
  Link2,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { adminUpdateOrgControlsAction } from "@/modules/orders/security-actions";
import { generateTablePin } from "@/modules/orders/security";

export interface AdminOrgSecuritySnapshot {
  tablePinEnabled: boolean;
  tablePinCode: string | null;
  orderRateLimitPerMin: number;
  mainMenuOrderMode: "view_only" | "takeaway";
  loyaltyEnabled: boolean;
  loyaltyTargetOrders: number;
  loyaltyRewardLabel: string;
}

export function OrgOrderSecurityControlCard({
  organizationId,
  initial,
}: Readonly<{
  organizationId: string;
  initial: AdminOrgSecuritySnapshot;
}>) {
  const [tablePinEnabled, setTablePinEnabled] = useState(initial.tablePinEnabled);
  const [tablePinCode, setTablePinCode] = useState(initial.tablePinCode ?? "");
  const [rateLimit, setRateLimit] = useState(String(initial.orderRateLimitPerMin));
  const [bioMode, setBioMode] = useState<"view_only" | "takeaway">(initial.mainMenuOrderMode);
  const [loyaltyEnabled, setLoyaltyEnabled] = useState(initial.loyaltyEnabled);
  const [loyaltyTarget, setLoyaltyTarget] = useState(String(initial.loyaltyTargetOrders));
  const [loyaltyReward, setLoyaltyReward] = useState(initial.loyaltyRewardLabel);
  const [busy, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await adminUpdateOrgControlsAction({
        organizationId,
        tablePinEnabled,
        tablePinCode,
        orderRateLimitPerMin: Number(rateLimit),
        mainMenuOrderMode: bioMode,
        loyaltyEnabled,
        loyaltyTargetOrders: Number(loyaltyTarget),
        loyaltyRewardLabel: loyaltyReward,
      });
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok && res.config) {
        setTablePinEnabled(res.config.tablePinEnabled);
        setTablePinCode(res.config.tablePinCode ?? "");
        setRateLimit(String(res.config.orderRateLimitPerMin));
      }
    });
  };

  return (
    <form
      onSubmit={handleSave}
      className="surface-panel rounded-2xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <ShieldCheck className="h-4.5 w-4.5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Master Controls: Order Security, Bio Link &amp; Loyalty
            </h3>
            <p className="text-[11px] text-muted">
              Override Table PIN, anti-spam rate limit, Instagram bio mode &amp; loyalty remotely.
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="btn-primary !h-8 !px-4 !text-xs disabled:opacity-60"
        >
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>Save Controls</span>
        </button>
      </div>

      {feedback && (
        <output
          className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          {feedback.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
          <span>{feedback.text}</span>
        </output>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        {/* Table PIN & Rate Limit */}
        <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
              <KeyRound className="h-3.5 w-3.5 text-primary" />
              Table PIN &amp; Anti-Spam
            </span>
            <input
              type="checkbox"
              aria-label="Enable Table PIN"
              checked={tablePinEnabled}
              onChange={(e) => setTablePinEnabled(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <input
              value={tablePinCode}
              onChange={(e) =>
                setTablePinCode(e.target.value.replaceAll(/\D/g, "").slice(0, 4))
              }
              inputMode="numeric"
              maxLength={4}
              placeholder="4-digit PIN"
              className="input-field !h-8 flex-1 font-mono !text-xs font-extrabold tracking-[0.25em]"
            />
            <button
              type="button"
              onClick={() => {
                setTablePinEnabled(true);
                setTablePinCode(generateTablePin());
              }}
              className="btn-secondary !h-8 shrink-0 !px-2.5 !text-[11px]"
              title="Generate fresh 4-digit PIN"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>

          <label className="block space-y-1 text-[11px] font-semibold text-muted">
            <span>Max orders / min / QR</span>
            <input
              type="number"
              min={2}
              max={60}
              value={rateLimit}
              onChange={(e) => setRateLimit(e.target.value)}
              className="input-field !h-8 !text-xs tabular-nums text-foreground"
            />
          </label>
        </div>

        {/* Instagram Bio / Main Menu Link */}
        <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Link2 className="h-3.5 w-3.5 text-primary" />
            Main Menu / Bio Link Mode
          </span>
          <select
            value={bioMode}
            onChange={(e) => setBioMode(e.target.value as "view_only" | "takeaway")}
            className="input-field !h-8 !text-xs text-foreground"
          >
            <option value="view_only">View Only (Safe Default)</option>
            <option value="takeaway">Allow Takeaway (Name + Phone)</option>
          </select>
          <p className="text-[11px] leading-relaxed text-muted">
            Table, Room &amp; Counter QRs always allow dine-in ordering. This controls public bio
            links only.
          </p>
        </div>

        {/* Loyalty Reward Milestone */}
        <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Gift className="h-3.5 w-3.5 text-primary" />
              Loyalty Rewards
            </span>
            <input
              type="checkbox"
              aria-label="Enable Loyalty Rewards"
              checked={loyaltyEnabled}
              onChange={(e) => setLoyaltyEnabled(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-1 space-y-1 text-[10px] font-semibold text-muted">
              <span>Orders</span>
              <input
                type="number"
                min={2}
                max={500}
                value={loyaltyTarget}
                onChange={(e) => setLoyaltyTarget(e.target.value)}
                className="input-field !h-8 !text-xs tabular-nums text-foreground"
              />
            </label>
            <label className="col-span-2 space-y-1 text-[10px] font-semibold text-muted">
              <span>Free Reward</span>
              <input
                value={loyaltyReward}
                onChange={(e) => setLoyaltyReward(e.target.value)}
                maxLength={60}
                className="input-field !h-8 !text-xs text-foreground"
              />
            </label>
          </div>
        </div>
      </div>
    </form>
  );
}
