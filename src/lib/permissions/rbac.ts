export const DEFAULT_ROLES = [
  "owner",
  "admin",
  "manager",
  "cashier",
  "waiter",
  "kitchen",
  "receptionist",
  "housekeeping",
  "custom",
] as const;

export type RoleKey = (typeof DEFAULT_ROLES)[number];

export const PERMISSIONS = [
  "organization:manage",
  "organization:ownership_transfer",
  "subscription:manage",
  "outlets:manage",
  "staff:manage",
  "roles:manage",
  "menu:read",
  "menu:write",
  "qr:read",
  "qr:manage",
  "tables:read",
  "tables:manage",
  "orders:read",
  "orders:create",
  "orders:update_status",
  "orders:cancel",
  "kitchen:read",
  "kitchen:update",
  "billing:read",
  "billing:manage",
  "refunds:manage",
  "inventory:read",
  "inventory:manage",
  "crm:read",
  "crm:manage",
  "analytics:read",
  "hotel:rooms_manage",
  "hotel:requests_manage",
  "hotel:housekeeping_manage",
  "audit:read",
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSION_MAP: Record<RoleKey, readonly PermissionKey[]> = {
  owner: PERMISSIONS,
  admin: PERMISSIONS.filter((p) => p !== "organization:ownership_transfer"),
  manager: [
    "menu:read",
    "menu:write",
    "qr:read",
    "qr:manage",
    "tables:read",
    "tables:manage",
    "orders:read",
    "orders:create",
    "orders:update_status",
    "orders:cancel",
    "kitchen:read",
    "kitchen:update",
    "billing:read",
    "billing:manage",
    "inventory:read",
    "inventory:manage",
    "crm:read",
    "crm:manage",
    "analytics:read",
    "hotel:rooms_manage",
    "hotel:requests_manage",
    "hotel:housekeeping_manage",
  ],
  cashier: [
    "menu:read",
    "tables:read",
    "orders:read",
    "orders:create",
    "billing:read",
    "billing:manage",
  ],
  waiter: [
    "menu:read",
    "tables:read",
    "tables:manage",
    "orders:read",
    "orders:create",
    "orders:update_status",
  ],
  kitchen: ["kitchen:read", "kitchen:update"],
  receptionist: [
    "menu:read",
    "orders:read",
    "orders:create",
    "hotel:rooms_manage",
    "hotel:requests_manage",
  ],
  housekeeping: ["hotel:housekeeping_manage"],
  custom: [],
};

export function hasPermission(
  grantedPermissions: readonly PermissionKey[],
  required: PermissionKey,
): boolean {
  return grantedPermissions.includes(required);
}

export function assertPermission(
  grantedPermissions: readonly PermissionKey[],
  required: PermissionKey,
): void {
  if (!hasPermission(grantedPermissions, required)) {
    throw new Error(`Forbidden: missing required permission "${required}".`);
  }
}
