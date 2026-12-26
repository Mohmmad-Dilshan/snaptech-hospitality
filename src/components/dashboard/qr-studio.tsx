"use client";

import { useState } from "react";
import { Check, Copy, Download, ExternalLink, QrCode, ShieldCheck } from "lucide-react";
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
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedQrResponse | null>(null);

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
      <form onSubmit={handleGenerate} className="surface-panel rounded-2xl p-6 lg:col-span-5 space-y-5">
        <div>
          <h2 className="text-base font-bold text-foreground">Generate Secure QR</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Creates an opaque cryptographically random token. Only its SHA-256 hash is saved.
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="qr-label" className="block text-xs font-semibold text-foreground">
            Table or room label
          </label>
          <input
            id="qr-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
            placeholder="e.g. Table 01 or Room 204"
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="qr-type" className="block text-xs font-semibold text-foreground">
            Resource type
          </label>
          <select
            id="qr-type"
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as QrResourceType)}
            className="input-field mt-1.5"
          >
            {RESOURCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          <QrCode className="h-4 w-4" />
          {loading ? "Generating..." : "Generate secure QR"}
        </button>

        <div className="flex items-start gap-2 rounded-xl border border-primary/15 bg-primary-soft p-3 text-xs text-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Zero business secrets, table IDs, or personal identifiers are embedded inside QR codes.
          </span>
        </div>
      </form>

      <div className="surface-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-7">
        {result ? (
          <>
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
              {/* Printable Standee Preview */}
              <div className="w-52 shrink-0 rounded-2xl border border-border bg-white p-4 text-center shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-primary">
                  Scan to Order
                </div>
                <div className="my-2.5 flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={result.qr.pngDataUrl}
                    alt={`QR code for ${result.qr.label}`}
                    className="h-36 w-36"
                  />
                </div>
                <div className="text-sm font-bold text-foreground">{result.qr.label}</div>
                <div className="mt-0.5 text-[10px] text-muted">{APP_CONFIG.brand}</div>
              </div>

              <div className="min-w-0 flex-1 space-y-3.5 text-sm">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                    <Check className="h-3 w-3" />
                    Ready to print
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-foreground">{result.qr.label}</h3>
                  <p className="text-xs uppercase tracking-wider text-muted">
                    Type: {result.qr.resourceType}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-muted">Scan target URL</p>
                  <div className="mt-1 flex items-center gap-2">
                    <code className="block flex-1 truncate rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                      {result.qr.scanUrl}
                    </code>
                    <button
                      type="button"
                      onClick={copyScanUrl}
                      className="btn-secondary !p-1.5 shrink-0"
                      aria-label="Copy scan link"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-muted">Stored SHA-256 hash</p>
                  <code className="mt-1 block truncate rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-muted">
                    {result.qr.tokenHash}
                  </code>
                </div>

                {!result.persisted && (
                  <p className="text-xs text-muted">
                    Preview mode — connect Supabase to persist this QR code.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5 border-t border-border pt-4">
              <button type="button" onClick={downloadPng} className="btn-primary !py-2 !text-xs">
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </button>
              <button type="button" onClick={downloadSvg} className="btn-secondary !py-2 !text-xs">
                <Download className="h-3.5 w-3.5" />
                Download SVG
              </button>
              <a
                href={result.qr.scanUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary !py-2 !text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Preview menu
              </a>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <QrCode className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-bold text-foreground">Ready to generate</h3>
            <p className="mt-1.5 max-w-sm text-sm text-muted">
              Enter a table, room, or desk label to preview a printable standee card with PNG and
              SVG downloads.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
