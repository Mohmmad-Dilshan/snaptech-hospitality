"use client";

import { useState } from "react";
import { Download, QrCode, ShieldCheck } from "lucide-react";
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

const RESOURCE_OPTIONS: readonly { value: QrResourceType; label: string }[] = [
  { value: "table", label: "Restaurant / Cafe Table" },
  { value: "room", label: "Hotel Room" },
  { value: "counter", label: "Service Counter" },
  { value: "reception", label: "Reception Desk" },
  { value: "menu", label: "Digital Menu" },
  { value: "wifi", label: "Wi-Fi Access" },
  { value: "feedback", label: "Guest Feedback" },
  { value: "custom", label: "Custom Service Page" },
];

export function QrStudio() {
  const [label, setLabel] = useState("Table 01");
  const [resourceType, setResourceType] = useState<QrResourceType>("table");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedQrResponse | null>(null);

  const handleGenerate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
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
    } catch {
      setError("Network error while generating QR code.");
    } finally {
      setLoading(false);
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
    <div className="grid gap-6 lg:grid-cols-5">
      <form onSubmit={handleGenerate} className="glass-panel rounded-2xl p-6 lg:col-span-2 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">Generate Secure QR</h2>
          <p className="mt-1 text-xs text-muted">
            Creates a cryptographically random opaque token. Only the SHA-256 hash is stored in PostgreSQL.
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="qr-label" className="block text-sm font-medium text-foreground">
            Location / label
          </label>
          <input
            id="qr-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
            placeholder="e.g. Table 01 or Room 204"
            className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="qr-type" className="block text-sm font-medium text-foreground">
            Resource type
          </label>
          <select
            id="qr-type"
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as QrResourceType)}
            className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          >
            {RESOURCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark disabled:opacity-60 transition-colors"
        >
          <QrCode className="h-4 w-4" />
          {loading ? "Generating..." : "Generate secure QR"}
        </button>

        <div className="flex items-start gap-2 rounded-xl border border-primary/15 bg-primary/5 p-3 text-xs text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            No business secrets, table IDs, or customer data are embedded inside generated QR codes.
          </span>
        </div>
      </form>

      <div className="glass-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-3">
        {result ? (
          <>
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
              <div className="rounded-2xl border border-white/90 bg-white p-4 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={result.qr.pngDataUrl}
                  alt={`QR code for ${result.qr.label}`}
                  className="h-48 w-48"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-3 text-sm">
                <div>
                  <span className="inline-block rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
                    Ready to download
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-foreground">{result.qr.label}</h3>
                  <p className="text-xs uppercase tracking-wide text-muted">
                    Type: {result.qr.resourceType}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-muted">Token hash (stored in DB)</p>
                  <code className="mt-1 block truncate rounded-lg border border-border bg-white/70 px-2.5 py-1.5 text-[11px] text-foreground">
                    {result.qr.tokenHash}
                  </code>
                </div>

                <div>
                  <p className="text-xs font-medium text-muted">Scan target URL</p>
                  <code className="mt-1 block truncate rounded-lg border border-border bg-white/70 px-2.5 py-1.5 text-[11px] text-foreground">
                    {result.qr.scanUrl}
                  </code>
                </div>

                {!result.persisted && (
                  <p className="text-xs text-muted">
                    Local preview mode — persistence activates once Supabase is connected.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-border/60 pt-4">
              <button
                type="button"
                onClick={downloadPng}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={downloadSvg}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/80 px-4 py-2 text-sm font-medium text-foreground hover:bg-white"
              >
                <Download className="h-4 w-4" />
                Download SVG
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-white/70 text-primary">
              <QrCode className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-foreground">No QR generated yet</h3>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Enter a table, room, or service label on the left to generate a real, scannable QR code
              with SVG and PNG downloads.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
