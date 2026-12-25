import type { TableState } from "@/config/app";

export const TABLE_STATE_META: Record<
  TableState,
  { label: string; badgeClass: string }
> = {
  available: {
    label: "Available",
    badgeClass: "bg-success/10 text-success border-success/25",
  },
  occupied: {
    label: "Occupied",
    badgeClass: "bg-primary/10 text-primary border-primary/25",
  },
  reserved: {
    label: "Reserved",
    badgeClass: "bg-warning/10 text-warning border-warning/25",
  },
  cleaning: {
    label: "Cleaning",
    badgeClass: "bg-slate-200/70 text-foreground border-border",
  },
  disabled: {
    label: "Disabled",
    badgeClass: "bg-danger/10 text-danger border-danger/25",
  },
};
