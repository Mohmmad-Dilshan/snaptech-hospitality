export const APP_CONFIG = {
  brand: "SnapTech Digital",
  name: "SnapTech Hospitality OS",
  tagline: "One intelligent platform to simplify everyday business operations.",
  defaultCurrency: "INR",
  defaultLocale: "en-IN",
  defaultTimezone: "Asia/Kolkata",
  defaultLanguage: "en",
  supportEmail: "support@snaptechdigital.com",
} as const;

export const BUSINESS_TYPES = [
  "cafe",
  "restaurant",
  "hotel",
  "cloud_kitchen",
  "bakery",
  "resort",
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "served",
  "completed",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const TABLE_STATES = [
  "available",
  "occupied",
  "reserved",
  "cleaning",
  "disabled",
] as const;

export type TableState = (typeof TABLE_STATES)[number];
