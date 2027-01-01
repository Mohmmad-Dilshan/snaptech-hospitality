import { z } from "zod";
import { BUSINESS_TYPES } from "@/config/app";
import { DEFAULT_ROLES } from "@/lib/permissions/rbac";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
    .regex(/[0-9]/, "Password must include at least one number."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const setPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
      .regex(/[0-9]/, "Password must include at least one number."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const onboardingOrgSchema = z.object({
  name: z.string().trim().min(2, "Business name is required."),
  businessType: z.enum(BUSINESS_TYPES),
  businessEmail: z.string().trim().email("Enter a valid business email."),
  contactPhone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,15}$/, "Enter a valid contact number."),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9A-Z]{15}$/, "GSTIN must be 15 alphanumeric characters.")
    .optional()
    .or(z.literal("")),
});

export const createOutletSchema = z.object({
  name: z.string().trim().min(2, "Outlet name is required."),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,16}$/, "Use 2–16 uppercase letters, numbers, or hyphens."),
  address: z.string().trim().min(4, "Outlet address is required."),
  city: z.string().trim().min(2, "City is required."),
  state: z.string().trim().min(2, "State is required."),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,15}$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
});

export const inviteStaffSchema = z.object({
  email: z.string().trim().email("Enter a valid staff email."),
  roleKey: z.enum(DEFAULT_ROLES).exclude(["owner"]),
  outletId: z.string().uuid("Select a valid outlet.").optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type OnboardingOrgInput = z.infer<typeof onboardingOrgSchema>;
export type CreateOutletInput = z.infer<typeof createOutletSchema>;
export type InviteStaffInput = z.infer<typeof inviteStaffSchema>;
