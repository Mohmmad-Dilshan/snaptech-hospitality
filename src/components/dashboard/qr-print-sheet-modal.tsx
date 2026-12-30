"use client";

import { useMemo, useState } from "react";
import { Check, Download, Loader2, Printer, Scissors } from "lucide-react";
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
  getFillPageCopies,
  getQrPrintLayout,
  type QrPerPage,
} from "@/lib/qr/print-layouts";
import { downloadPrintSheetPng } from "@/lib/qr/sheet-png";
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

function MiniSheetPreview({
  cols,
  rows,
  filledCount,
  isPlain,
}: Readonly<{
  cols: number;
  rows: number;
  filledCount: number;
  isPlain: boolean;
}>) {
  const totalSlots = cols * rows;
  const slotFillClass = isPlain ? "bg-slate-800/80" : "bg-primary";
  return (
    <div
      aria-hidden="true"
      className="grid h-16 w-12 shrink-0 gap-0.5 rounded-md border border-border-strong bg-white p-1 shadow-2xs"
      style={{
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
      }}
    >
      {Array.from({ length: totalSlots }, (_, idx) => (
        <span
          key={idx}
          className={`rounded-[2px] ${
            idx < filledCount ? slotFillClass : "bg-slate-100"
          }`}
        />
      ))}
    </div>
  );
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
  const [copiesPerQr, setCopiesPerQr] = useState<number>(1);
  const [showCutGuides, setShowCutGuides] = useState(true);
  const [showVenueName, setShowVenueName] = useState(true);
  const [busyMode, setBusyMode] = useState<"print" | "png" | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedRows = useMemo(
    () => activeRows.filter((r) => selectedSet.has(r.id)),
    [activeRows, selectedSet],
  );
  const fillCopies = getFillPageCopies(selectedRows.length, perPage);
  const totalCards = selectedRows.length * copiesPerQr;
  const totalPages = countA4Pages(totalCards, perPage);
  const layout = getQrPrintLayout(perPage);
  const busy = busyMode !== null;

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const loadSelectedPrintable = async () => {
    const fetched = await fetchAllChunked(selectedRows);
    const printable: PrintableQrCard[] = [];
    for (const qr of fetched) {
      if (!qr) continue;
      const meta = getQrTypeMeta(qr.resourceType);
      printable.push(buildPrintableCard(qr, meta.tagline, businessName));
    }
    return {
      printable,
      skipped: selectedRows.length - printable.length,
    };
  };

  const runAction = async (mode: "print" | "png") => {
    if (selectedRows.length === 0) {
      setLocalError("Select at least 1 QR code first.");
      return;
    }

    setBusyMode(mode);
    setLocalError(null);
    try {
      const { printable, skipped } = await loadSelectedPrintable();
      if (printable.length === 0) {
        setLocalError(
          "No saved QR tokens found yet — open a QR card and tap Regenerate once.",
        );
        return;
      }

      const opts = { perPage, showCutGuides, showVenueName, copiesPerQr };
      const styleLabel = initialStyle === "plain" ? "Plain" : "Branded";
      const totalOut = printable.length * copiesPerQr;

      if (mode === "png") {
        const pageCount = await downloadPrintSheetPng(printable, initialStyle, opts);
        const pageWord = pageCount === 1 ? "page" : "pages";
        onDone({
          ok: true,
          text: `Downloaded ${pageCount} ${styleLabel} A4 PNG ${pageWord} (${totalOut} cards, ${layout.label} ${layout.gridLabel}).`,
        });
        onClose();
        return;
      }

      const opened = printStandeeCards(printable, initialStyle, opts);
      if (!opened) {
        setLocalError(
          "Could not open print dialog — tap Save A4 PNG instead to print easily.",
        );
        return;
      }
      const skipNote = skipped > 0 ? ` (${skipped} older QR skipped)` : "";
      onDone({
        ok: true,
        text: `Opened print sheet: ${totalOut} ${styleLabel} cards (${layout.label} ${layout.gridLabel})${skipNote}.`,
      });
      onClose();
    } catch {
      setLocalError("Could not prepare A4 sheet. Try again.");
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <AppModal
      open={open}
      title="Print A4 QR Sheet"
      subtitle="Save as crisp A4 PNG (works best on phones & print shops) or print directly."
      onClose={onClose}
      maxWidth="lg"
    >
      <div className="space-y-4">
        {/* 1. Style */}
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

        {/* 3. Copies (including Fill Page!) & Cut/Name Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted">Copies:</span>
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
            {fillCopies > 1 && (
              <button
                type="button"
                onClick={() => setCopiesPerQr(fillCopies)}
                className={`h-7 rounded-lg border px-2.5 text-[11px] font-bold transition-colors ${
                  copiesPerQr === fillCopies
                    ? "border-primary bg-primary text-white"
                    : "border-primary/30 bg-primary-soft text-primary hover:border-primary"
                }`}
              >
                Fill Page ({fillCopies}×)
              </button>
            )}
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

        {/* 4. Select QR Codes */}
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

          <div className="grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-border bg-background/50 p-2 sm:grid-cols-3">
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

        {/* Footer: Mini A4 Preview + Dual Clear Actions */}
        <div className="flex flex-col gap-3 border-t border-border pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <MiniSheetPreview
              cols={layout.cols}
              rows={layout.rows}
              filledCount={Math.min(perPage, totalCards)}
              isPlain={initialStyle === "plain"}
            />
            <div className="text-xs leading-relaxed text-muted">
              <p className="font-bold text-foreground tabular-nums">
                {totalCards} {totalCards === 1 ? "card" : "cards"} · {totalPages} A4{" "}
                {totalPages === 1 ? "page" : "pages"}
              </p>
              <p>
                {layout.label} ({layout.gridLabel}) ·{" "}
                {initialStyle === "plain" ? "Plain white" : "Themed"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              disabled={busy || selectedRows.length === 0}
              onClick={() => void runAction("png")}
              className="btn-primary !h-10 !px-3.5 !text-xs disabled:opacity-50"
            >
              {busyMode === "png" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>{busyMode === "png" ? "Saving..." : "Save A4 PNG"}</span>
            </button>
            <button
              type="button"
              disabled={busy || selectedRows.length === 0}
              onClick={() => void runAction("print")}
              className="btn-secondary !h-10 !px-3.5 !text-xs disabled:opacity-50"
            >
              {busyMode === "print" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              <span>{busyMode === "print" ? "Opening..." : "Print / PDF"}</span>
            </button>
          </div>
        </div>
      </div>
    </AppModal>
  );
}
