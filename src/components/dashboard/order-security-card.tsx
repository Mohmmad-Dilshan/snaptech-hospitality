"use client";

import { useState, useTransition } from "react";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  RefreshCw,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { AppModal } from "@/components/shared/app-modal";
import {
  rotateBusinessTablePinAction,
  saveBusinessOrderSecurityAction,
} from "@/modules/orders/security-actions";
import type { OrderSecurityConfig } from "@/modules/orders/security";

export function OrderSecurityCard({
  initialConfig,
  migrationReady,
  canEdit,
}: Readonly<{
  initialConfig: OrderSecurityConfig;
  migrationReady: boolean;
  canEdit: boolean;
}>) {
  const [config, setConfig] = useState<OrderSecurityConfig>(initialConfig);
  const [modalOpen, setModalOpen] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(initialConfig.tablePinEnabled);
  const [pinCode, setPinCode] = useState(initialConfig.tablePinCode ?? "");
  const [rateLimit, setRateLimit] = useState(String(initialConfig.orderRateLimitPerMin));
  const [busy, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const openModal = () => {
    setPinEnabled(config.tablePinEnabled);
    setPinCode(config.tablePinCode ?? "");
    setRateLimit(String(config.orderRateLimitPerMin));
    setFeedback(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveBusinessOrderSecurityAction({
        tablePinEnabled: pinEnabled,
        tablePinCode: pinCode,
        orderRateLimitPerMin: Number(rateLimit),
      });
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok && res.config) {
        setConfig(res.config);
        setModalOpen(false);
      }
    });
  };

  const handleRotate = () => {
    startTransition(async () => {
      const res = await rotateBusinessTablePinAction();
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok && res.config) {
        setConfig((prev) => ({
          ...prev,
          tablePinEnabled: true,
          tablePinCode: res.config?.tablePinCode ?? prev.tablePinCode,
        }));
      }
    });
  };

  return (
    <section className="surface-panel rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground">
              Order Security &amp; Anti-Spam
            </h2>
            <p className="text-xs text-muted">
              Stop fake photo-QR orders with an optional 4-digit Table PIN &amp; rate limit.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              config.tablePinEnabled
                ? "bg-success/10 text-success"
                : "bg-surface-subtle text-muted"
            }`}
          >
            <KeyRound className="h-3 w-3" />
            {config.tablePinEnabled && config.tablePinCode
              ? `PIN: ${config.tablePinCode}`
              : "Table PIN: OFF"}
          </span>

          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary tabular-nums">
            Limit: {config.orderRateLimitPerMin}/min
          </span>

          {canEdit && (
            <>
              {config.tablePinEnabled && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRotate}
                  className="btn-secondary !h-8 !px-3 !text-xs disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
                  <span>Rotate PIN</span>
                </button>
              )}
              <button
                type="button"
                onClick={openModal}
                className="btn-primary !h-8 !px-3.5 !text-xs"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>Configure</span>
              </button>
            </>
          )}
        </div>
      </div>

      {!migrationReady && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] font-medium text-amber-900">
          Anti-spam rate limit ({config.orderRateLimitPerMin}/min) is active by default. Run{" "}
          <code className="font-mono font-bold">0018_order_security_pin_and_limits.sql</code> in
          Supabase SQL Editor to save custom Table PIN settings.
        </p>
      )}

      {feedback && !modalOpen && (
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

      <AppModal
        open={modalOpen}
        title="Order Security Settings"
        subtitle="Protect against remote photo-QR pranks and rapid order spam."
        onClose={() => setModalOpen(false)}
        maxWidth="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {feedback && !feedback.ok && (
            <p
              role="alert"
              className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger"
            >
              {feedback.text}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3">
            <label htmlFor="toggle-table-pin" className="cursor-pointer">
              <span className="block text-xs font-bold text-foreground">
                Require 4-Digit Table PIN
              </span>
              <span className="block text-[11px] text-muted">
                Guests enter today&apos;s PIN once at checkout to block remote fake orders.
              </span>
            </label>
            <input
              id="toggle-table-pin"
              type="checkbox"
              checked={pinEnabled}
              onChange={(e) => setPinEnabled(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-primary"
            />
          </div>

          {pinEnabled && (
            <label className="block space-y-1 text-xs font-semibold text-foreground">
              <span>4-Digit PIN (leave blank to auto-generate)</span>
              <input
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replaceAll(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                maxLength={4}
                placeholder="e.g. 4829"
                className="input-field font-mono font-extrabold tracking-[0.35em]"
              />
            </label>
          )}

          <label className="block space-y-1 text-xs font-semibold text-foreground">
            <span>Max Orders Per Minute (per Table / QR)</span>
            <input
              type="number"
              min={2}
              max={60}
              value={rateLimit}
              onChange={(e) => setRateLimit(e.target.value)}
              className="input-field tabular-nums"
            />
            <span className="text-[11px] font-normal text-muted">
              Recommended: 8/min allows groups of 3–4 friends while blocking spam floods.
            </span>
          </label>

          <div className="flex justify-end gap-2 border-t border-border pt-3.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setModalOpen(false)}
              className="btn-secondary !h-9 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-primary !h-9 !px-4 !text-xs disabled:opacity-60"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </AppModal>
    </section>
  );
}
