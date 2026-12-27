"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Loader2,
  Pencil,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  QrActionButtons,
  QrDetailsPanel,
  QrStandeeCard,
  getQrTypeMeta,
  useStandeeTheme,
  type QrArtifactView,
} from "@/components/dashboard/qr-shared";
import {
  buildPrintableCard,
  printStandeeCards,
  type PrintableQrCard,
} from "@/lib/qr/standee";
import { WIFI_SECURITY_MODES, type WifiSecurityMode } from "@/lib/qr/wifi";
import {
  deleteQrAction,
  renameQrAction,
  setQrStatusAction,
} from "@/modules/qr/actions";

export interface SavedQrRow {
  id: string;
  label: string;
  resourceType: string;
  status: string;
  createdAt?: string;
}

const FILTER_TABS = ["all", "active", "revoked"] as const;

function getRegenerateLabel(isWifi: boolean, showWifiRegen: boolean, missingToken: boolean): string {
  if (isWifi) {
    return showWifiRegen ? "Save Fresh Wi-Fi QR" : "Update Wi-Fi Details / Regenerate";
  }
  return missingToken ? "Regenerate Fresh QR" : "Replace / Regenerate QR";
}

export function SavedQrTable({
  rows,
  businessName,
}: Readonly<{
  rows: SavedQrRow[];
  businessName?: string | null;
}>) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof FILTER_TABS)[number]>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [themeId] = useStandeeTheme();
  const [printingSheet, setPrintingSheet] = useState(false);
  const [updating, startTransition] = useTransition();

  // QR Viewer Modal State
  const [modalRow, setModalRow] = useState<SavedQrRow | null>(null);
  const [loadingModal, setLoadingModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [missingToken, setMissingToken] = useState(false);
  const [migrationPending, setMigrationPending] = useState(false);
  const [viewedQr, setViewedQr] = useState<QrArtifactView | null>(null);

  // Optional Wi-Fi regenerate inputs inside modal
  const [showWifiRegen, setShowWifiRegen] = useState(false);
  const [regenSsid, setRegenSsid] = useState("");
  const [regenSecurity, setRegenSecurity] = useState<WifiSecurityMode>("WPA");
  const [regenPassword, setRegenPassword] = useState("");

  const counts = useMemo(() => {
    const active = rows.filter((r) => r.status === "active").length;
    const revoked = rows.length - active;
    return { all: rows.length, active, revoked };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (
        q &&
        !r.label.toLowerCase().includes(q) &&
        !r.resourceType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, query, statusFilter]);

  const saveRename = (id: string) => {
    startTransition(async () => {
      const res = await renameQrAction(id, draftLabel);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) setEditingId(null);
    });
  };

  const handlePrintActiveSheet = async () => {
    const activeRows = filtered.filter((r) => r.status === "active");
    if (activeRows.length === 0) {
      setFeedback({ ok: false, text: "No active QR codes in this view to print." });
      return;
    }

    setPrintingSheet(true);
    setFeedback(null);
    try {
      const results = await Promise.all(
        activeRows.map(async (row) => {
          const res = await fetch(`/api/qr/${row.id}`, { cache: "no-store" });
          const data = (await res.json()) as {
            missingToken?: boolean;
            qr?: QrArtifactView;
          };
          if (!res.ok || data.missingToken || !data.qr) return null;
          const meta = getQrTypeMeta(data.qr.resourceType);
          return buildPrintableCard(data.qr, meta.tagline, businessName);
        }),
      );

      const printable: PrintableQrCard[] = results.filter(
        (card): card is PrintableQrCard => card !== null,
      );
      const skipped = activeRows.length - printable.length;

      if (printable.length === 0) {
        setFeedback({
          ok: false,
          text: "No saved QR tokens found yet — open a QR card and tap Regenerate once.",
        });
        return;
      }

      const opened = printStandeeCards(printable, themeId);
      if (!opened) {
        setFeedback({
          ok: false,
          text: "Pop-up blocked — allow pop-ups in your browser to open the A4 print sheet.",
        });
        return;
      }

      setFeedback({
        ok: true,
        text:
          skipped > 0
            ? `Opened A4 print sheet with ${printable.length} cards (${skipped} older QR skipped — regenerate to include).`
            : `Opened A4 print sheet with ${printable.length} ready-to-cut QR cards.`,
      });
    } catch {
      setFeedback({ ok: false, text: "Could not prepare print sheet. Try again." });
    } finally {
      setPrintingSheet(false);
    }
  };

  const openQrViewer = async (row: SavedQrRow) => {
    setModalRow(row);
    setViewedQr(null);
    setModalError(null);
    setMissingToken(false);
    setMigrationPending(false);
    setShowWifiRegen(false);
    setRegenSsid("");
    setRegenPassword("");
    setRegenSecurity("WPA");
    setLoadingModal(true);

    try {
      const res = await fetch(`/api/qr/${row.id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data?.error?.message ?? "Could not load QR code.");
        return;
      }
      if (data.missingToken) {
        setMissingToken(true);
        setMigrationPending(Boolean(data.migrationPending));
        if (row.resourceType === "wifi") setShowWifiRegen(true);
        return;
      }
      setViewedQr(data.qr as QrArtifactView);
    } catch {
      setModalError("Network error while loading QR code.");
    } finally {
      setLoadingModal(false);
    }
  };

  const regenerateQr = async (row: SavedQrRow) => {
    setModalError(null);

    if (row.resourceType === "wifi") {
      if (!showWifiRegen) {
        setShowWifiRegen(true);
        return;
      }
      if (!regenSsid.trim()) {
        setModalError("Enter your Wi-Fi network name (SSID).");
        return;
      }
      if (regenSecurity !== "nopass" && !regenPassword) {
        setModalError("Enter your Wi-Fi password, or choose Open.");
        return;
      }
    }

    setLoadingModal(true);
    try {
      let requestInit: RequestInit = { method: "POST" };
      if (row.resourceType === "wifi") {
        const wifiPayload: {
          ssid: string;
          security: WifiSecurityMode;
          password?: string;
        } = {
          ssid: regenSsid.trim(),
          security: regenSecurity,
        };
        if (regenSecurity !== "nopass") {
          wifiPayload.password = regenPassword;
        }
        requestInit = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wifi: wifiPayload }),
        };
      }

      const res = await fetch(`/api/qr/${row.id}`, requestInit);
      const data = await res.json();
      if (!res.ok) {
        setModalError(data?.error?.message ?? "Could not regenerate QR code.");
        return;
      }
      setMissingToken(false);
      setMigrationPending(false);
      setShowWifiRegen(false);
      setViewedQr(data.qr as QrArtifactView);
      setFeedback({ ok: true, text: `Fresh QR generated for "${row.label}".` });
      router.refresh();
    } catch {
      setModalError("Network error while regenerating QR code.");
    } finally {
      setLoadingModal(false);
    }
  };

  const closeModal = () => {
    setModalRow(null);
    setViewedQr(null);
    setModalError(null);
    setShowWifiRegen(false);
  };

  const modalMeta = modalRow ? getQrTypeMeta(modalRow.resourceType) : null;

  return (
    <div className="min-w-0 space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="surface-card min-w-0 rounded-2xl p-3.5 sm:p-4">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-muted sm:text-[11px]">
            Total QRs
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.all}
          </p>
        </div>
        <div className="surface-card min-w-0 rounded-2xl p-3.5 sm:p-4">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-success sm:text-[11px]">
            Active
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.active}
          </p>
        </div>
        <div className="surface-card min-w-0 rounded-2xl p-3.5 sm:p-4">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-danger sm:text-[11px]">
            Revoked
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.revoked}
          </p>
        </div>
      </div>

      <div className="surface-panel min-w-0 space-y-4 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    active
                      ? "bg-primary text-white"
                      : "bg-background text-muted hover:text-foreground"
                  }`}
                >
                  {tab} <span className="ml-1 tabular-nums opacity-75">{counts[tab]}</span>
                </button>
              );
            })}
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search QR codes..."
                className="input-field !py-1.5 !pl-8 !text-xs"
              />
            </div>
            <button
              type="button"
              disabled={printingSheet || counts.active === 0}
              onClick={() => void handlePrintActiveSheet()}
              className="btn-secondary !h-9 shrink-0 !px-3 !text-xs disabled:opacity-50"
            >
              {printingSheet ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              <span>{printingSheet ? "Preparing..." : "Print Sheet"}</span>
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

        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No matching QR codes found.</p>
        ) : (
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((qr) => {
              const isActive = qr.status === "active";
              const isEditing = editingId === qr.id;
              const meta = getQrTypeMeta(qr.resourceType);
              const Icon = meta.icon;

              return (
                <div
                  key={qr.id}
                  className="flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-border bg-background/50 p-4 transition-colors hover:border-border-strong hover:bg-surface"
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isActive ? "bg-primary-soft text-primary" : "bg-surface-subtle text-muted"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              value={draftLabel}
                              onChange={(e) => setDraftLabel(e.target.value)}
                              className="input-field !py-1 !px-2 !text-xs"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={updating}
                              onClick={() => saveRename(qr.id)}
                              aria-label="Save name"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel rename"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <h3 className="truncate text-sm font-bold text-foreground">{qr.label}</h3>
                        )}
                        <p className="mt-0.5 truncate text-[11px] text-muted">
                          {meta.label}
                          {qr.createdAt ? ` · ${qr.createdAt.slice(0, 10)}` : ""}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${
                        isActive
                          ? "border-success/25 bg-success/10 text-success"
                          : "border-danger/25 bg-danger/10 text-danger"
                      }`}
                    >
                      {qr.status}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void openQrViewer(qr)}
                    className="btn-primary !h-9 w-full !text-xs"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    View / Download QR
                  </button>

                  <div className="flex items-center gap-2 border-t border-border/70 pt-3">
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await setQrStatusAction(qr.id, isActive ? "revoked" : "active");
                          setFeedback({ ok: res.ok, text: res.message });
                        })
                      }
                      className={`flex-1 rounded-xl border py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                        isActive
                          ? "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                          : "border-success/25 bg-success/10 text-success hover:bg-success/20"
                      }`}
                    >
                      {isActive ? "Revoke" : "Reactivate"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Rename ${qr.label}`}
                      onClick={() => {
                        setEditingId(qr.id);
                        setDraftLabel(qr.label);
                      }}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:text-foreground"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${qr.label}`}
                      disabled={updating}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await deleteQrAction(qr.id);
                          setFeedback({ ok: res.ok, text: res.message });
                        })
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:border-danger/35 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* View / Re-Download / Regenerate QR Modal */}
      {modalRow && (
        <dialog
          open
          aria-modal="true"
          aria-label={`QR code for ${modalRow.label}`}
          className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-center justify-center border-0 bg-black/45 p-3 backdrop-blur-[2px] sm:p-4"
        >
          <div className="max-h-[92dvh] w-full min-w-0 max-w-md space-y-5 overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:p-6">
            <div className="flex min-w-0 items-center justify-between gap-3 border-b border-border pb-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-foreground">{modalRow.label}</h2>
                <p className="text-xs capitalize text-muted">
                  {modalMeta?.label ?? modalRow.resourceType} QR · {modalRow.status}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close QR preview"
                onClick={closeModal}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-foreground hover:bg-surface-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingModal && (
              <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs font-medium">Loading scannable QR...</span>
              </div>
            )}

            {!loadingModal && modalError && (
              <p
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
              >
                {modalError}
              </p>
            )}

            {!loadingModal && missingToken && (
              <div className="space-y-4 py-2 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <QrCode className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-foreground">
                    Saved before QR re-view was enabled
                  </h3>
                  <p className="text-xs leading-relaxed text-muted">
                    {migrationPending
                      ? "Run migration 0010_qr_encrypted_token.sql in Supabase SQL Editor to store QR codes permanently, or regenerate a fresh QR right now."
                      : "This older QR only stored a one-way security hash. Regenerate below to save a fresh viewable & downloadable QR on this same card."}
                  </p>
                </div>
              </div>
            )}

            {!loadingModal && viewedQr && (
              <div className="min-w-0 space-y-4">
                <QrStandeeCard artifact={viewedQr} businessName={businessName} />
                {viewedQr.resourceType === "wifi" && viewedQr.payloadKind !== "wifi" && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                    This older Wi-Fi QR points to your menu link. Tap{" "}
                    <strong>Update Wi-Fi Details</strong> below to replace it with a real phone
                    auto-join Wi-Fi QR.
                  </p>
                )}
                <QrDetailsPanel artifact={viewedQr} />
                <QrActionButtons artifact={viewedQr} businessName={businessName} />
              </div>
            )}

            {/* Inline Wi-Fi regen fields when updating/regenerating a Wi-Fi QR */}
            {!loadingModal && modalRow.resourceType === "wifi" && showWifiRegen && (
              <div className="space-y-3 rounded-xl border border-primary/20 bg-primary-soft/50 p-3.5 text-left">
                <p className="text-xs font-bold text-primary">Enter Wi-Fi details</p>
                <input
                  value={regenSsid}
                  onChange={(e) => setRegenSsid(e.target.value)}
                  placeholder="Wi-Fi Name (SSID)"
                  className="input-field bg-surface !py-2 !text-xs"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {WIFI_SECURITY_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setRegenSecurity(mode)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                        regenSecurity === mode
                          ? "border-primary bg-surface text-primary"
                          : "border-border bg-surface/70 text-muted"
                      }`}
                    >
                      {mode === "nopass" ? "Open" : mode}
                    </button>
                  ))}
                </div>
                {regenSecurity !== "nopass" && (
                  <input
                    value={regenPassword}
                    onChange={(e) => setRegenPassword(e.target.value)}
                    placeholder="Wi-Fi Password"
                    type="password"
                    className="input-field bg-surface !py-2 !text-xs"
                  />
                )}
              </div>
            )}

            {!loadingModal && (missingToken || viewedQr) && (
              <button
                type="button"
                onClick={() => void regenerateQr(modalRow)}
                className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                  missingToken
                    ? "btn-primary"
                    : "border border-border bg-background text-muted hover:text-foreground"
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {getRegenerateLabel(modalRow.resourceType === "wifi", showWifiRegen, missingToken)}
              </button>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}
