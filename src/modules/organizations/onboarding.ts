import type { BusinessType } from "@/config/app";

export interface OnboardingStepDefinition {
  step: number;
  key: string;
  title: string;
  description: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStepDefinition[] = [
  {
    step: 1,
    key: "business_type",
    title: "Business Type",
    description: "Select whether you run a cafe, restaurant, hotel, or another hospitality format.",
  },
  {
    step: 2,
    key: "organization",
    title: "Organization Profile",
    description: "Add your business name, official email, contact number, and optional GSTIN.",
  },
  {
    step: 3,
    key: "outlet",
    title: "First Outlet",
    description: "Configure your primary location, city, state, and outlet code.",
  },
  {
    step: 4,
    key: "review",
    title: "Review & Finish",
    description: "Confirm details before creating your isolated organization workspace.",
  },
] as const;

export function generateOrganizationSlug(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "organization";
}

export function isRestaurantVertical(type: BusinessType): boolean {
  return type === "cafe" || type === "restaurant" || type === "cloud_kitchen" || type === "bakery";
}
