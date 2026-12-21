import "server-only";
import type { IDataService } from "@/services/IDataService";
import { type PushSubscriptionRecord } from "@/types/premium";
import { groupSubscriptionsByUser } from "@/lib/notifications/subscriptions";
import { type AuthRole } from "@/types/auth";
import { getConfiguredNotificationUsers } from "@/lib/notifications/accounts";

export async function buildNotificationRecipients({
  dataService,
  subscriptions,
  targetPlayerId,
  targetUserId,
}: {
  dataService: IDataService;
  subscriptions: PushSubscriptionRecord[];
  targetPlayerId?: string;
  targetUserId?: string;
}) {
  // La votación pertenece a la cuenta. Dos usuarios pueden compartir jugador.
  const byUser = groupSubscriptionsByUser(
    subscriptions.filter((s) => !targetUserId || s.userId === targetUserId),
  );
  const recipients = new Map<
    string,
    {
      playerId?: string;
      role?: AuthRole;
      userId: string;
      userName?: string;
      userSubscriptions: PushSubscriptionRecord[];
    }
  >();

  for (const [userId, devices] of byUser) {
    const userSubscriptions = devices.filter(
      (s) => s.playerId && (!targetPlayerId || targetPlayerId === s.playerId),
    );
    if (!userSubscriptions.length) continue;
    recipients.set(userId, {
      playerId: userSubscriptions[0].playerId,
      role: "player",
      userId,
      userSubscriptions,
    });
  }

  for (const user of await getConfiguredNotificationUsers(dataService)) {
    if (targetUserId && user.id !== targetUserId) continue;
    if (targetPlayerId && user.playerId !== targetPlayerId) continue;
    const current = recipients.get(user.id);
    const userSubscriptions = byUser.get(user.id) ?? [];
    recipients.set(user.id, {
      playerId: current?.playerId ?? user.playerId ?? userSubscriptions[0]?.playerId,
      role: user.role,
      userId: user.id,
      userName: user.name,
      userSubscriptions,
    });
  }
  return recipients;
}
