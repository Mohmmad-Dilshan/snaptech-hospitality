"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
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
  const [credentials, setCredentials] = useState<SeededCredential[]>([]);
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
                Category Demo Showcase (All 6 Formats)
              </h2>
              <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-bold text-muted tabular-nums">
                {existingDemoCount}/6 Live
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              One-click setup creates 1 complete venue in every category (Café, Restaurant, Hotel,
              Cloud Kitchen, Bakery, Resort) with real login, 4 categories, 8 dishes &amp; offers,
              scannable QRs, live orders, and guest reviews.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {existingDemoCount > 0 && (
            <>
              {confirmRemove ? (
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
              )}
            </>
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
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {existingDemoCount >= 6 ? "Check Demos" : "Create 6 Demo Businesses"}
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
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-subtle/60 text-[10px] font-bold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-2.5">Business</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Login Email</th>
                <th className="px-3 py-2.5">Password</th>
                <th className="px-3 py-2.5 text-right">QR Menu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {credentials.map((cred) => (
                <tr key={cred.email}>
                  <td className="px-3 py-2.5 font-bold text-foreground">
                    {cred.name}
                    <span className="ml-1.5 rounded bg-primary-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary">
                      {cred.planCode.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 capitalize text-muted">
                    {cred.businessType.replaceAll("_", " ")}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-foreground">
                    <div className="inline-flex items-center gap-1.5">
                      <span>{cred.email}</span>
                      <button
                        type="button"
                        aria-label={`Copy ${cred.email}`}
                        onClick={() => void copyText(`e-${cred.email}`, cred.email)}
                        className="text-muted hover:text-primary"
                      >
                        {copiedKey === `e-${cred.email}` ? (
                          <Check className="h-3 w-3 text-success" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-foreground">
                    {cred.status === "created" ? (
                      <div className="inline-flex items-center gap-1.5">
                        <span>{cred.password}</span>
                        <button
                          type="button"
                          aria-label={`Copy password for ${cred.email}`}
                          onClick={() => void copyText(`p-${cred.email}`, cred.password)}
                          className="text-muted hover:text-primary"
                        >
                          {copiedKey === `p-${cred.email}` ? (
                            <Check className="h-3 w-3 text-success" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <span className="text-muted">{cred.note || cred.password}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {cred.sampleMenuPath ? (
                      <a
                        href={cred.sampleMenuPath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                      >
                        Open
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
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
