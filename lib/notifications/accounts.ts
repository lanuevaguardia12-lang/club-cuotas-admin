import "server-only";
import type { IDataService } from "@/services/IDataService";
import { getConfiguredAuthUsers } from "@/services/auth/env-admin-user-store";
import type { AuthUser } from "@/types/auth";
import { logServerError } from "@/lib/log-server-error";

/** Combina las cuentas de jugadores y técnicos. La cuenta guardada prevalece sobre la configuración. */
export async function getConfiguredNotificationUsers(
  dataService: IDataService,
): Promise<AuthUser[]> {
  const users = new Map<string, AuthUser>();

  try {
    for (const user of getConfiguredAuthUsers().filter(canReceiveMatchAlerts)) {
      users.set(user.id, user);
    }
  } catch {
    // Configured users are optional for notification fan-out.
  }

  const accountUsers = await dataService.getAccountUsers().catch((error) => {
    logServerError("notification.account_failed", error);
    return [];
  });

  for (const account of accountUsers.filter(canReceiveMatchAlerts)) {
    users.set(account.userId, {
      id: account.userId,
      name: account.name,
      playerId: account.playerId,
      role: account.role,
      username: account.username,
    });
  }

  return [...users.values()];
}

function canReceiveMatchAlerts(user: Pick<AuthUser, "role" | "playerId">) {
  return user.role === "coach" || (user.role === "player" && Boolean(user.playerId));
}
