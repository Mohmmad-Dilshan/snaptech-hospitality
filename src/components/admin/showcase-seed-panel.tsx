"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Loader2,
  QrCode,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  removeShowcaseDemosAction,
  seedShowcaseDemosAction,
  type SeededCredential,
} from "@/modules/admin/showcase-actions";

interface ShowcaseSeedPanelProps {
  readonly existingDemoCount: number;
}

export function ShowcaseSeedPanel({ existingDemoCount }: ShowcaseSeedPanelProps) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [createdCreds, setCreatedCreds] = useState<SeededCredential[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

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
      setCreatedCreds(res.credentials.filter((c) => c.status === "created"));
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
        setCreatedCreds([]);
        router.refresh();
      }
    });
  };

  return (
    <section className="surface-panel rounded-2xl px-4 py-3 sm:px-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-foreground">
              Demo Showcase{" "}
              <span className="ml-1 rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-bold text-muted tabular-nums">
                {existingDemoCount}/6 Live
              </span>
            </p>
            <p className="truncate text-[11px] text-muted">
              All real &amp; demo businesses appear together below with banners, logos, QR &amp; Menu links.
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
                  className="inline-flex h-8 items-center rounded-xl bg-danger px-3 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-50"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemove(false)}
                  className="btn-secondary !h-8 !px-2.5 !text-[11px]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmRemove(true)}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-danger/25 bg-danger/10 px-3 text-[11px] font-semibold text-danger hover:bg-danger/20 disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" />
                <span>Remove Demos</span>
              </button>
            )
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleSeed}
            className="btn-primary !h-8 !px-3.5 !text-[11px] disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <QrCode className="h-3.5 w-3.5" />
            )}
            <span>
              {existingDemoCount >= 6 ? "Sync Demo Photos" : "Create 6 Demos"}
            </span>
          </button>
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

      {createdCreds.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border bg-background/40">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-2">New Demo Business</th>
                <th className="px-3 py-2">Login Email</th>
                <th className="px-3 py-2">Password (save once)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {createdCreds.map((cred) => (
                <tr key={cred.email}>
                  <td className="px-3 py-2 font-bold text-foreground">{cred.name}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-foreground">{cred.email}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{cred.password}</span>
                      <button
                        type="button"
                        aria-label={`Copy password for ${cred.email}`}
                        onClick={() => void copyText(cred.email, cred.password)}
                        className="text-muted hover:text-primary"
                      >
                        {copiedKey === cred.email ? (
                          <Check className="h-3 w-3 text-success" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
