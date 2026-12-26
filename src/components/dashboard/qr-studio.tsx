"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  BookOpen,
  Check,
  ConciergeBell,
  Copy,
  Download,
  ExternalLink,
  MessageSquare,
  Printer,
  QrCode,
  ShieldCheck,
  Store,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import type { QrResourceType } from "@/modules/qr/service";

interface GeneratedQrResponse {
  qr: {
    tokenHash: string;
    scanUrl: string;
    svg: string;
    pngDataUrl: string;
    resourceType: QrResourceType;
    label: string;
  };
  persisted: boolean;
}

export interface TableSuggestion {
  id: string;
  tableNumber: string;
  label: string | null;
}

const RESOURCE_OPTIONS: readonly {
  value: QrResourceType;
  label: string;
  tagline: string;
  icon: typeof UtensilsCrossed;
}[] = [
  { value: "table", label: "Table", tagline: "Scan to Order", icon: UtensilsCrossed },
  { value: "room", label: "Room", tagline: "Room Service", icon: BedDouble },
  { value: "counter", label: "Counter", tagline: "Order Here", icon: Store },
  { value: "reception", label: "Reception", tagline: "Guest Services", icon: ConciergeBell },
  { value: "menu", label: "Menu", tagline: "View Menu", icon: BookOpen },
  { value: "wifi", label: "Wi-Fi", tagline: "Guest Wi-Fi", icon: Wifi },
  { value: "feedback", label: "Feedback", tagline: "Rate Your Visit", icon: MessageSquare },
];

export function QrStudio({
  initialLabel,
  initialType,
  tableSuggestions = [],
  businessName,
}: Readonly<{
  initialLabel?: string;
  initialType?: QrResourceType;
  tableSuggestions?: readonly TableSuggestion[];
  businessName?: string | null;
}>) {
  const router = useRouter();
  const [label, setLabel] = useState(initialLabel ?? "Table 01");
  const [resourceType, setResourceType] = useState<QrResourceType>(initialType ?? "table");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedQrResponse | null>(null);

  const selectedMeta =
    RESOURCE_OPTIONS.find((opt) => opt.value === resourceType) ?? RESOURCE_OPTIONS[0];

  const handleGenerate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setCopied(false);
    setLoading(true);
    try {
      const response = await fetch("/api/qr/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, resourceType }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Failed to generate QR code.");
        return;
      }
      setResult(data as GeneratedQrResponse);
      router.refresh();
    } catch {
      setError("Network error while generating QR code.");
    } finally {
      setLoading(false);
    }
  };

  const copyScanUrl = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.qr.scanUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const downloadSvg = () => {
    if (!result) return;
    const blob = new Blob([result.qr.svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${result.qr.label.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "qr"}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    if (!result) return;
    const link = document.createElement("a");
    link.href = result.qr.pngDataUrl;
    link.download = `${result.qr.label.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "qr"}.png`;
    link.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleGenerate} className="surface-panel rounded-2xl p-5 sm:p-6 lg:col-span-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-foreground">Create Secure QR Code</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Pick a type, enter the table or room name, and print or download instantly.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger"
          >
            {error}
          </div>
        )}

        {/* One-tap type pills */}
        <div>
          <span className="block text-xs font-semibold text-foreground">Where will it be placed?</span>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {RESOURCE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = resourceType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setResourceType(opt.value)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? "border-primary bg-primary-soft text-primary ring-1 ring-primary/20"
                      : "border-border bg-background/60 text-muted hover:border-border-strong hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Real table quick-pick */}
        {tableSuggestions.length > 0 && resourceType === "table" && (
          <div>
            <span className="block text-xs font-semibold text-muted">Quick pick from your tables</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {tableSuggestions.slice(0, 12).map((t) => {
                const candidate = t.label ? `${t.tableNumber} · ${t.label}` : `Table ${t.tableNumber}`;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLabel(candidate)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      label === candidate
                        ? "border-foreground bg-foreground text-white"
                        : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                    }`}
                  >
                    {t.tableNumber}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="qr-label" className="block text-xs font-semibold text-foreground">
            Display label (printed on card)
          </label>
          <input
            id="qr-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
            placeholder="e.g. Table 01, Rooftop 04, Room 204"
            className="input-field mt-1.5"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary h-11 w-full">
          <QrCode className="h-4 w-4" />
          {loading ? "Generating..." : "Generate secure QR"}
        </button>

        <div className="flex items-start gap-2 rounded-xl border border-primary/15 bg-primary-soft p-3 text-xs text-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Each QR uses a unique SHA-256 hashed opaque token — you can revoke it anytime if misplaced.
          </span>
        </div>
      </form>

      <div className="surface-panel flex flex-col justify-between rounded-2xl p-5 sm:p-6 lg:col-span-6">
        {result ? (
          <>
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
              {/* Printable Standee Preview */}
              <div className="w-56 shrink-0 rounded-2xl border-2 border-foreground/10 bg-white p-5 text-center shadow-sm">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
                  {selectedMeta.tagline}
                </div>
                <div className="my-3 flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={result.qr.pngDataUrl}
                    alt={`QR code for ${result.qr.label}`}
                    className="h-40 w-40"
                  />
                </div>
                <div className="text-base font-extrabold text-foreground">{result.qr.label}</div>
                <div className="mt-1 text-[10px] font-medium text-muted">
                  {businessName || APP_CONFIG.brand}
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-3.5 text-sm w-full">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                    <Check className="h-3 w-3" />
                    Saved &amp; Ready
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-foreground">{result.qr.label}</h3>
                  <p className="text-xs capitalize text-muted">{result.qr.resourceType} QR</p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-muted">Customer scan link</p>
                  <div className="mt-1 flex items-center gap-2">
                    <code className="block flex-1 truncate rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                      {result.qr.scanUrl}
                    </code>
                    <button
                      type="button"
                      onClick={copyScanUrl}
                      className="btn-secondary !p-2 shrink-0"
                      aria-label="Copy scan link"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {!result.persisted && (
                  <p className="text-xs text-muted">
                    Preview mode — connect Supabase to save this QR code.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2 border-t border-border pt-4 sm:flex sm:flex-wrap">
              <button type="button" onClick={downloadPng} className="btn-primary !py-2 !text-xs">
                <Download className="h-3.5 w-3.5" />
                PNG
              </button>
              <button type="button" onClick={downloadSvg} className="btn-secondary !py-2 !text-xs">
                <Download className="h-3.5 w-3.5" />
                SVG
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-secondary !py-2 !text-xs"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
              <a
                href={result.qr.scanUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary !py-2 !text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Test Menu
              </a>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <QrCode className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-bold text-foreground">Live Standee Preview</h3>
            <p className="mt-1.5 max-w-xs text-sm text-muted">
              Choose a location type and label to preview a printable table card with PNG, SVG &amp;
              instant test link.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
