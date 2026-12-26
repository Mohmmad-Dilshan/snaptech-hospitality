"use client";

import { useTransition } from "react";
import { setQrStatusAction } from "@/modules/qr/actions";

export interface SavedQrRow {
  id: string;
  label: string;
  resourceType: string;
  status: string;
}

export function SavedQrTable({ rows }: { rows: SavedQrRow[] }) {
  const [updating, startTransition] = useTransition();

  return (
    <div className="glass-panel rounded-3xl p-6">
      <h2 className="text-base font-semibold text-foreground">
        Saved QR Codes ({rows.length})
      </h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border/70 text-xs uppercase text-muted">
            <tr>
              <th className="py-2.5 pr-4">Label</th>
              <th className="py-2.5 pr-4">Type</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((qr) => {
              const isActive = qr.status === "active";
              return (
                <tr key={qr.id}>
                  <td className="py-3 pr-4 font-medium text-foreground">{qr.label}</td>
                  <td className="py-3 pr-4 capitalize text-muted">{qr.resourceType}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isActive
                          ? "border-success/30 bg-success/10 text-success"
                          : "border-danger/30 bg-danger/10 text-danger"
                      }`}
                    >
                      {qr.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() =>
                        startTransition(async () => {
                          await setQrStatusAction(qr.id, isActive ? "revoked" : "active");
                        })
                      }
                      className={`rounded-full border px-3 py-1 text-xs font-semibold disabled:opacity-50 ${
                        isActive
                          ? "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                          : "border-success/25 bg-success/10 text-success hover:bg-success/20"
                      }`}
                    >
                      {isActive ? "Revoke" : "Reactivate"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
