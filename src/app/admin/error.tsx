"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function AdminError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  return (
    <div className="surface-panel mx-auto max-w-lg rounded-2xl p-8 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-danger/20 bg-danger/10 text-danger">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-bold text-foreground">
          Could not load this admin view
        </h2>
        <p className="text-xs leading-relaxed text-muted">
          {error.message || "A temporary network or database error occurred. Please retry."}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={reset}
          className="btn-primary !h-9 !px-4 !text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Try again</span>
        </button>
        <Link href="/admin" className="btn-secondary !h-9 !px-4 !text-xs">
          Overview
        </Link>
      </div>
    </div>
  );
}
