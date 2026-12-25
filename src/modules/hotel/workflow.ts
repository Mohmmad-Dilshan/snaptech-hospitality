export const GUEST_REQUEST_STATUSES = [
  "submitted",
  "assigned",
  "in_progress",
  "completed",
] as const;

export type GuestRequestStatus = (typeof GUEST_REQUEST_STATUSES)[number];

export const GUEST_REQUEST_CATEGORIES = [
  { key: "food_order", label: "Room Service Food" },
  { key: "housekeeping", label: "Housekeeping" },
  { key: "extra_towel", label: "Extra Towels" },
  { key: "water", label: "Drinking Water" },
  { key: "laundry", label: "Laundry Service" },
  { key: "maintenance", label: "Maintenance" },
  { key: "reception_callback", label: "Reception Contact" },
  { key: "feedback", label: "Feedback" },
] as const;

export const ALLOWED_GUEST_REQUEST_TRANSITIONS: Record<
  GuestRequestStatus,
  readonly GuestRequestStatus[]
> = {
  submitted: ["assigned"],
  assigned: ["in_progress"],
  in_progress: ["completed"],
  completed: [],
};

export function canTransitionGuestRequest(
  from: GuestRequestStatus,
  to: GuestRequestStatus,
): boolean {
  return ALLOWED_GUEST_REQUEST_TRANSITIONS[from].includes(to);
}

export function assertGuestRequestTransition(
  from: GuestRequestStatus,
  to: GuestRequestStatus,
): void {
  if (!canTransitionGuestRequest(from, to)) {
    throw new Error(
      `Invalid guest request transition: cannot move from "${from}" to "${to}".`,
    );
  }
}
