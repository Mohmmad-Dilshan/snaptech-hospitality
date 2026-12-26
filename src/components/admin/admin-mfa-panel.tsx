"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/database/supabase/client";

type MfaMode = "loading" | "enroll_idle" | "enroll_verify" | "challenge" | "verified";

function getStatusBadge(mode: MfaMode): { label: string; className: string } {
  if (mode === "verified") {
    return {
      label: "ON · Protected",
      className: "border-success/25 bg-success/10 text-success",
    };
  }
  if (mode === "challenge") {
    return {
      label: "Locked · Verify",
      className: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  return {
    label: "OFF · Optional",
    className: "border-border bg-surface-subtle text-muted",
  };
}

export function AdminMfaPanel() {
  const [mode, setMode] = useState<MfaMode>("loading");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const [{ data: factors }, { data: aal }] = await Promise.all([
          supabase.auth.mfa.listFactors(),
          supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        ]);

        const verifiedFactor = (factors?.totp ?? []).find((f) => f.status === "verified");
        if (!verifiedFactor) {
          setMode("enroll_idle");
          return;
        }

        setFactorId(verifiedFactor.id);
        setMode(aal?.currentLevel === "aal2" ? "verified" : "challenge");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load 2FA status.");
        setMode("enroll_idle");
      }
    };
    void init();
  }, []);

  const startEnroll = async () => {
    setError(null);
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "SnapTech Master Admin",
      });
      if (enrollErr || !data) {
        setError(enrollErr?.message ?? "Failed to start 2FA enrollment.");
        return;
      }
      setFactorId(data.id);
      setQrSvg(data.totp.qr_code);
      setSecret(data.totp.secret);
      setMode("enroll_verify");
    } finally {
      setBusy(false);
    }
  };

  const disableMfa = async () => {
    if (!factorId) return;
    setError(null);
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: unenrollErr } = await supabase.auth.mfa.unenroll({ factorId });
      if (unenrollErr) {
        setError(unenrollErr.message);
        return;
      }
      setFactorId(null);
      setQrSvg(null);
      setSecret(null);
      setMode("enroll_idle");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!factorId) return;
    setError(null);
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
        factorId,
      });
      if (chErr || !challenge) {
        setError(chErr?.message ?? "Failed to create MFA challenge.");
        return;
      }
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code: code.trim(),
      });
      if (verErr) {
        setError(verErr.message);
        return;
      }
      setCode("");
      setMode("verified");
    } finally {
      setBusy(false);
    }
  };

  const badge = getStatusBadge(mode);

  return (
    <div className="surface-panel rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary-soft text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">Two-Factor Authentication (2FA)</h2>
            <p className="text-xs text-muted">
              Optional TOTP lock using Google Authenticator or Authy.
            </p>
          </div>
        </div>
        {mode !== "loading" && (
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${badge.className}`}
          >
            {badge.label}
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-2.5 text-xs font-medium text-danger"
        >
          {error}
        </div>
      )}

      {mode === "loading" && (
        <div className="flex items-center gap-2 text-xs text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Checking 2FA status...</span>
        </div>
      )}

      {mode === "verified" && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-success/25 bg-success/10 p-4 text-xs font-medium text-success">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              2FA is enabled and verified for this session (AAL2). Password alone cannot access admin
              controls.
            </span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void disableMfa()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-danger/25 bg-danger/10 px-3.5 text-xs font-semibold text-danger transition-colors hover:bg-danger/20 disabled:opacity-50"
          >
            <ShieldOff className="h-3.5 w-3.5" />
            <span>{busy ? "Disabling..." : "Turn OFF 2FA"}</span>
          </button>
        </div>
      )}

      {mode === "enroll_idle" && (
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-muted">
            2FA is currently <strong>OFF</strong> on this account so you can access Master Admin
            easily. Turn it ON anytime for extra protection.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void startEnroll()}
            className="btn-primary !h-10 !text-xs"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{busy ? "Preparing..." : "Turn ON 2FA Authenticator"}</span>
          </button>
        </div>
      )}

      {mode === "enroll_verify" && (
        <form onSubmit={(e) => void verifyCode(e)} className="space-y-4">
          <p className="text-xs text-muted">
            Scan this QR code in Google Authenticator or Authy, then enter the 6-digit code below.
          </p>
          {qrSvg && (
            <div className="mx-auto w-fit rounded-2xl border border-border bg-white p-3 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrSvg} alt="2FA setup QR code" className="h-44 w-44" />
            </div>
          )}
          {secret && (
            <p className="text-center text-xs text-muted">
              Manual key:{" "}
              <code className="rounded bg-surface-subtle px-2 py-0.5 font-mono text-foreground">
                {secret}
              </code>
            </p>
          )}
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="000000"
            className="input-field text-center font-mono text-lg tracking-[0.4em]"
          />
          <button type="submit" disabled={busy} className="btn-primary !h-10 w-full !text-xs">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{busy ? "Verifying..." : "Verify & Turn ON 2FA"}</span>
          </button>
        </form>
      )}

      {mode === "challenge" && (
        <form onSubmit={(e) => void verifyCode(e)} className="space-y-4">
          <p className="text-xs text-muted">
            Enter the 6-digit code from your authenticator app to unlock Master Admin.
          </p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="000000"
            className="input-field text-center font-mono text-lg tracking-[0.4em]"
          />
          <button type="submit" disabled={busy} className="btn-primary !h-10 w-full !text-xs">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{busy ? "Verifying..." : "Unlock Master Admin"}</span>
          </button>
        </form>
      )}
    </div>
  );
}
