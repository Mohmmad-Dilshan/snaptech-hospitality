"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/database/supabase/client";

type MfaMode = "loading" | "enroll_idle" | "enroll_verify" | "challenge" | "verified";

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
        if (aal?.currentLevel === "aal2") {
          setMode("verified");
        } else {
          setMode("challenge");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load 2FA status.");
        setMode("enroll_idle");
      }
    };
    init();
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

  return (
    <div className="surface-panel mx-auto max-w-lg rounded-2xl p-7 space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/15 bg-primary-soft text-primary">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-foreground">Two-Factor Authentication (2FA)</h2>
          <p className="text-xs text-muted">
            Protect Master Admin with Google Authenticator or Authy (TOTP).
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {mode === "loading" && (
        <div className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking 2FA status...
        </div>
      )}

      {mode === "verified" && (
        <div className="flex items-start gap-3 rounded-xl border border-success/25 bg-success/10 p-4 text-sm font-medium text-success">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            2FA is enabled and verified for this session (AAL2). Password alone cannot access admin
            controls.
          </span>
        </div>
      )}

      {mode === "enroll_idle" && (
        <div className="space-y-4">
          <p className="text-sm text-muted">
            2FA is not enabled yet on this admin account. Turn it on to require a 6-digit code
            every time you open Master Admin.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={startEnroll}
            className="btn-dark"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Preparing..." : "Enable 2FA Authenticator"}
          </button>
        </div>
      )}

      {mode === "enroll_verify" && (
        <form onSubmit={verifyCode} className="space-y-4">
          <p className="text-sm text-muted">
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
          <button type="submit" disabled={busy} className="btn-dark w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Verifying..." : "Verify & Activate 2FA"}
          </button>
        </form>
      )}

      {mode === "challenge" && (
        <form onSubmit={verifyCode} className="space-y-4">
          <p className="text-sm text-muted">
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
          <button type="submit" disabled={busy} className="btn-dark w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Verifying..." : "Unlock Master Admin"}
          </button>
        </form>
      )}
    </div>
  );
}
