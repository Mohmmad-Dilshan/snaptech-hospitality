import { Loader2 } from "lucide-react";

export function AdminLoadingState() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="surface-panel flex items-center gap-2.5 rounded-2xl px-5 py-3.5 text-xs font-semibold text-muted">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Verifying Master Admin session...</span>
      </div>
    </div>
  );
}
