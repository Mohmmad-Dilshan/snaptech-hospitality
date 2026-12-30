"use client";

import { useMemo, useState } from "react";
import { Check, Loader2, Printer, Scissors } from "lucide-react";
import { AppModal } from "@/components/shared/app-modal";
import {
  QrThemePicker,
  getQrTypeMeta,
  type QrArtifactView,
} from "@/components/dashboard/qr-shared";
import type { SavedQrRow } from "@/components/dashboard/saved-qr-table";
import {
  DEFAULT_QR_PER_PAGE,
  QR_PRINT_LAYOUTS,
  countA4Pages,
  getQrPrintLayout,
  type QrPerPage,
} from "@/lib/qr/print-layouts";
import {
  buildPrintableCard,
  printStandeeCards,
  type PrintableQrCard,
} from "@/lib/qr/standee";
import type { QrCardStyle } from "@/lib/qr/themes";

const COPY_OPTIONS = [1, 2, 4] as const;

const QR_ARTIFACT_CACHE = new Map<string, QrArtifactView>();

export function getCachedQrArtifact(rowId: string): QrArtifactView | undefined {
  return QR_ARTIFACT_CACHE.get(rowId);
}

export function setCachedQrArtifact(rowId: string, artifact: QrArtifactView): void {
  QR_ARTIFACT_CACHE.set(rowId, artifact);
}

export async function fetchQrArtifactCached(
  rowId: string,
): Promise<QrArtifactView | null> {
  const cached = QR_ARTIFACT_CACHE.get(rowId);
  if (cached) return cached;
  const res = await fetch(`/api/qr/${rowId}`, { cache: "no-store" });
  const data = (await res.json()) as {
    missingToken?: boolean;
    qr?: QrArtifactView;
  };
  if (!res.ok || data.missingToken || !data.qr) return null;
  QR_ARTIFACT_CACHE.set(rowId, data.qr);
  return data.qr;
}

async function fetchAllChunked(
  rows: readonly SavedQrRow[],
): Promise<(QrArtifactView | null)[]> {
  const results: (QrArtifactView | null)[] = [];
  const chunkSize = 6;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const slice = rows.slice(i, i + chunkSize);
    const batch = await Promise.all(slice.map((row) => fetchQrArtifactCached(row.id)));
    results.push(...batch);
  }
  return results;
}

export function QrPrintSheetModal({
  open,
  activeRows,
  businessName,
  initialStyle,
  onStyleChange,
  onClose,
  onDone,
}: Readonly<{
  open: boolean;
  activeRows: readonly SavedQrRow[];
  businessName?: string | null;
  initialStyle: QrCardStyle;
  onStyleChange: (next: QrCardStyle) => void;
  onClose: () => void;
  onDone: (feedback: { ok: boolean; text: string }) => void;
}>) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    activeRows.map((r) => r.id),
  );
  const [perPage, setPerPage] = useState<QrPerPage>(DEFAULT_QR_PER_PAGE);
  const [copiesPerQr, setCopiesPerQr] = useState<(typeof COPY_OPTIONS)[number]>(1);
  const [showCutGuides, setShowCutGuides] = useState(true);
  const [showVenueName, setShowVenueName] = useState(true);
  const [printing, setPrinting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedRows = useMemo(
    () => activeRows.filter((r) => selectedSet.has(r.id)),
    [activeRows, selectedSet],
  );
  const totalCards = selectedRows.length * copiesPerQr;
  const totalPages = countA4Pages(totalCards, perPage);
  const layout = getQrPrintLayout(perPage);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handlePrint = async () => {
    if (selectedRows.length === 0) {
      setLocalError("Select at least 1 QR code to print.");
      return;
    }

    setPrinting(true);
    setLocalError(null);
    try {
      const fetched = await fetchAllChunked(selectedRows);
      const printable: PrintableQrCard[] = [];
      for (const qr of fetched) {
        if (!qr) continue;
        const meta = getQrTypeMeta(qr.resourceType);
        printable.push(buildPrintableCard(qr, meta.tagline, businessName));
      }

      const skipped = selectedRows.length - printable.length;
      if (printable.length === 0) {
        setLocalError(
          "No saved QR tokens found yet — open a QR card and tap Regenerate once.",
        );
        return;
      }

      const opened = printStandeeCards(printable, initialStyle, {
        perPage,
        showCutGuides,
        showVenueName,
        copiesPerQr,
      });
      if (!opened) {
        setLocalError(
          "Pop-up blocked — allow pop-ups in your browser to open the A4 print sheet.",
        );
        return;
      }

      const styleLabel = initialStyle === "plain" ? "Plain" : "Branded";
      const msg =
        skipped > 0
          ? `Opened ${styleLabel} A4 sheet (${printable.length * copiesPerQr} cards, ${skipped} older QR skipped).`
          : `Opened ${styleLabel} A4 sheet with ${printable.length * copiesPerQr} cards (${layout.label} ${layout.gridLabel}).`;
      onDone({ ok: true, text: msg });
      onClose();
    } catch {
      setLocalError("Could not prepare print sheet. Try again.");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <AppModal
      open={open}
      title="Print A4 QR Sheet"
      subtitle="Pick plain or themed style, how many fit per page, and which QRs to print."
      onClose={onClose}
      maxWidth="lg"
    >
      <div className="space-y-4">
        {/* 1. Style (Plain White or 4 Designer Themes) */}
        <QrThemePicker value={initialStyle} onChange={onStyleChange} />

        {/* 2. Size / Cards per A4 Page */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Cards Per A4 Page
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {QR_PRINT_LAYOUTS.map((opt) => {
              const active = perPage === opt.perPage;
              return (
                <button
                  key={opt.perPage}
                  type="button"
                  onClick={() => setPerPage(opt.perPage)}
                  className={`rounded-xl border px-2 py-2 text-center transition-colors ${
                    active
                      ? "border-primary bg-primary-soft text-primary ring-1 ring-primary/20"
                      : "border-border bg-surface text-foreground hover:border-border-strong"
                  }`}
                >
                  <p className="text-sm font-extrabold tabular-nums">
                    {opt.perPage}
                  </p>
                  <p className="text-[10px] font-semibold opacity-80">
                    {opt.label}
                  </p>
                  <p className="text-[9px] text-muted">{opt.gridLabel}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Copies & Simple Options */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-muted">Copies each:</span>
            <div className="flex gap-1">
              {COPY_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCopiesPerQr(c)}
                  className={`h-7 rounded-lg border px-2.5 text-[11px] font-bold transition-colors ${
                    copiesPerQr === c
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-foreground hover:border-primary/40"
                  }`}
                >
                  {c}×
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-foreground">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showCutGuides}
                onChange={(e) => setShowCutGuides(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              <Scissors className="h-3 w-3 text-muted" />
              <span>Cut guides</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showVenueName}
                onChange={(e) => setShowVenueName(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              <span>Venue name</span>
            </label>
          </div>
        </div>

        {/* 4. Pick which QRs to include */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Select QR Codes ({selectedRows.length}/{activeRows.length})
            </p>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setSelectedIds(activeRows.map((r) => r.id))}
                className="text-primary hover:underline"
              >
                Select All
              </button>
              <span className="text-border">|</span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-muted hover:text-foreground hover:underline"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-border bg-background/50 p-2 sm:grid-cols-3">
            {activeRows.map((row) => {
              const checked = selectedSet.has(row.id);
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => toggleId(row.id)}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                    checked
                      ? "border-primary/40 bg-primary-soft/80 text-foreground"
                      : "border-border bg-surface text-muted hover:text-foreground"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? "border-primary bg-primary text-white"
                        : "border-border-strong bg-surface"
                    }`}
                  >
                    {checked && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span className="truncate">{row.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {localError && (
          <p
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-xs font-semibold text-danger"
          >
            {localError}
          </p>
        )}

        {/* Footer summary + action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
          <div className="text-xs text-muted">
            <strong className="font-bold text-foreground tabular-nums">
              {totalCards} {totalCards === 1 ? "card" : "cards"}
            </strong>{" "}
            · {totalPages} A4 {totalPages === 1 ? "page" : "pages"} ({layout.qrMm}mm QR)
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary !h-10 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={printing || selectedRows.length === 0}
              onClick={() => void handlePrint()}
              className="btn-primary !h-10 !px-4 !text-xs disabled:opacity-50"
            >
              {printing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              <span>{printing ? "Preparing..." : "Print / Save PDF"}</span>
            </button>
          </div>
        </div>
      </div>
    </AppModal>
  );
}
