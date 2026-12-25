import type { PermissionKey, RoleKey } from "@/lib/permissions/rbac";

export interface TenantContext {
  userId: string;
  organizationId: string;
  outletId?: string;
  role: RoleKey;
  permissions: readonly PermissionKey[];
}

export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
  };
}
