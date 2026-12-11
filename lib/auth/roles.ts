import type { AuthRole, AuthUser } from "@/types/auth";

export type Permission =
  | "matches:manage"
  | "dashboard:read"
  | "account:manage"
  | "players:read"
  | "players:write"
  | "teams:manage"
  | "cash-flow:read"
  | "cash-flow:write"
  | "player-expenses:manage"
  | "coach-records:manage"
  | "fee-calculator:manage"
  | "exports:read"
  | "settings:write"
  | "users:manage"
  | "audit:read"
  | "notifications:manage"
  | "surveys:manage"
  | "payments:manage"
  | "maintenance:manage"
  | "api:read"
  | "api:write"
  | "fixture:read"
  | "squad:read"
  | "player:self:read"
  | "player-of-match:vote"
  | "player-of-match:manage";

export const roleLabels: Record<AuthRole, string> = {
  admin: "Administrador",
  coach: "Director técnico",
  fan: "Fan",
  player: "Jugador",
  treasurer: "Tesorero",
};

export const roleDescriptions: Record<AuthRole, string> = {
  admin: "Acceso total al sistema, configuracion, usuarios, auditoria e integraciones.",
  coach: "Acceso operativo a fixture, plantel, registro de jugadores y votaciones.",
  fan: "Acceso social para hinchas y comunidad del club.",
  player: "Acceso personal al estado de sus cuotas y notificaciones.",
  treasurer: "Acceso financiero a cuotas, cash flow, pagos, reportes y auditoria.",
};

const rolePermissions: Record<AuthRole, Permission[]> = {
  admin: [
    "dashboard:read",
    "account:manage",
    "players:read",
    "players:write",
    "teams:manage",
    "cash-flow:read",
    "cash-flow:write",
    "player-expenses:manage",
    "coach-records:manage",
    "fee-calculator:manage",
    "exports:read",
    "settings:write",
    "users:manage",
    "audit:read",
    "notifications:manage",
    "surveys:manage",
    "payments:manage",
    "maintenance:manage",
    "api:read",
    "api:write",
    "fixture:read",
    "squad:read",
    "player:self:read",
    "player-of-match:manage",
  ],
  coach: [
    "matches:manage",
    "dashboard:read",
    "account:manage",
    "fixture:read",
    "squad:read",
    "player-of-match:vote",
  ],
  fan: [
    "dashboard:read",
    "account:manage",
    "fixture:read",
    "squad:read",
    "player-of-match:vote",
  ],
  player: [
    "dashboard:read",
    "account:manage",
    "fixture:read",
    "player:self:read",
    "player-of-match:vote",
  ],
  treasurer: [
    "dashboard:read",
    "account:manage",
    "players:read",
    "cash-flow:read",
    "cash-flow:write",
    "fee-calculator:manage",
    "exports:read",
    "audit:read",
    "payments:manage",
    "api:read",
    "api:write",
    "fixture:read",
    "player-of-match:vote",
  ],
};

export function getRolePermissions(role: AuthRole) {
  return rolePermissions[role];
}

export function hasPermission(user: AuthUser | null | undefined, permission: Permission) {
  if (!user) {
    return false;
  }

  return rolePermissions[user.role].includes(permission);
}

export function assertPermission(
  user: AuthUser | null | undefined,
  permission: Permission,
) {
  if (!hasPermission(user, permission)) {
    throw new Error("FORBIDDEN");
  }
}
