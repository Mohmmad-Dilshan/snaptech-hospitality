"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Maximize2,
  QrCode,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  removeShowcaseDemosAction,
  seedShowcaseDemosAction,
  type SeededCredential,
} from "@/modules/admin/showcase-actions";

interface ShowcaseSeedPanelProps {
  readonly existingDemoCount: number;
}

function CopyButton({
  value,
  active,
  label,
  onCopy,
}: Readonly<{
  value: string;
  active: boolean;
  label: string;
  onCopy: (val: string) => void;
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => onCopy(value)}
      className="shrink-0 text-muted hover:text-primary"
    >
      {active ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

export function ShowcaseSeedPanel({ existingDemoCount }: ShowcaseSeedPanelProps) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [credentials, setCredentials] = useState<SeededCredential[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [enlargedQr, setEnlargedQr] = useState<SeededCredential | null>(null);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleSeed = () => {
    setFeedback(null);
    setConfirmRemove(false);
    startTransition(async () => {
      const res = await seedShowcaseDemosAction();
      setFeedback({ ok: res.ok, text: res.message });
      if (res.credentials.length > 0) {
        setCredentials(res.credentials);
      }
      if (res.ok) router.refresh();
    });
  };

  const handleRemove = () => {
    setFeedback(null);
    setConfirmRemove(false);
    startTransition(async () => {
      const res = await removeShowcaseDemosAction();
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) {
        setCredentials([]);
        setEnlargedQr(null);
        router.refresh();
      }
    });
  };

  return (
    <section className="surface-panel rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-foreground">
                Category Demo Showcase (All 6 Formats · 100% Media + Live QRs)
              </h2>
              <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-bold text-muted tabular-nums">
                {existingDemoCount}/6 Live
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Populates bespoke logos, HD cover banners, all 48 dish photos, socials, GSTIN,
              address, live orders, reviews, and scannable QR codes ready to show clients right off
              your screen.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {existingDemoCount > 0 && (
            confirmRemove ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRemove}
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-danger px-3 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemove(false)}
                  className="btn-secondary !h-9 !px-3 !text-xs"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmRemove(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-danger/25 bg-danger/10 px-3 text-xs font-semibold text-danger hover:bg-danger/20 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove Demos</span>
              </button>
            )
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleSeed}
            className="btn-primary !h-9 !px-4 !text-xs disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <QrCode className="h-3.5 w-3.5" />
            )}
            <span>
              {existingDemoCount >= 6
                ? "Fill 100% Photos & Show QRs"
                : "Create 6 Complete Demos"}
            </span>
          </button>
        </div>
      </div>

      {feedback && (
        <output
          className={`block rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </output>
      )}

      {credentials.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {credentials.map((cred) => (
            <div
              key={cred.email}
              className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs flex flex-col"
            >
              <div className="relative h-24 w-full bg-surface-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cred.bannerFile}
                  alt={cred.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2.5">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-white/80 bg-white shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cred.logoFile}
                      alt={`${cred.name} logo`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 text-white">
                    <p className="truncate text-sm font-extrabold leading-tight">{cred.name}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/85">
                      {cred.businessType.replaceAll("_", " ")} · {cred.planCode.replaceAll("_", " ")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-3.5">
                {cred.qrDataUrl && (
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-background/60 p-2.5">
                    <button
                      type="button"
                      onClick={() => setEnlargedQr(cred)}
                      title="Click to enlarge QR for easy phone scan"
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-white p-1 transition-transform hover:scale-105"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cred.qrDataUrl}
                        alt={`Scan QR for ${cred.name}`}
                        className="h-full w-full object-contain"
                      />
                    </button>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-[11px] font-bold text-foreground">
                        Scan with phone camera
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEnlargedQr(cred)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-surface px-2 text-[10px] font-bold text-foreground hover:bg-surface-subtle"
                        >
                          <Maximize2 className="h-3 w-3" />
                          Enlarge
                        </button>
                        {cred.sampleMenuPath && (
                          <a
                            href={cred.sampleMenuPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2 text-[10px] font-bold text-white hover:opacity-90"
                          >
                            Menu
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-foreground">{cred.email}</span>
                    <CopyButton
                      value={cred.email}
                      active={copiedKey === `e-${cred.email}`}
                      label={`Copy ${cred.email}`}
                      onCopy={(v) => void copyText(`e-${cred.email}`, v)}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-muted">
                      {cred.status === "created" ? cred.password : (cred.note || cred.password)}
                    </span>
                    {cred.status === "created" && (
                      <CopyButton
                        value={cred.password}
                        active={copiedKey === `p-${cred.email}`}
                        label={`Copy password for ${cred.email}`}
                        onCopy={(v) => void copyText(`p-${cred.email}`, v)}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {enlargedQr?.qrDataUrl && (
        <dialog
          open
          aria-modal="true"
          aria-label={`QR code for ${enlargedQr.name}`}
          className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-center justify-center border-0 bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xs space-y-4 rounded-3xl border border-border bg-surface p-6 text-center shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="text-left">
                <h3 className="text-base font-extrabold text-foreground">{enlargedQr.name}</h3>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {enlargedQr.businessType.replaceAll("_", " ")} · Live Demo QR
                </p>
              </div>
              <button
                type="button"
                aria-label="Close QR preview"
                onClick={() => setEnlargedQr(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border text-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-auto aspect-square w-56 rounded-2xl border border-border bg-white p-3 shadow-inner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={enlargedQr.qrDataUrl}
                alt={`Large scannable QR for ${enlargedQr.name}`}
                className="h-full w-full object-contain"
              />
            </div>

            <p className="text-xs text-muted">
              Point any phone camera at this QR to preview the live menu instantly.
            </p>

            {enlargedQr.sampleMenuPath && (
              <a
                href={enlargedQr.sampleMenuPath}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary w-full !h-10 !text-xs"
              >
                Open Live Menu in New Tab
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </dialog>
      )}
    </section>
  );
}
