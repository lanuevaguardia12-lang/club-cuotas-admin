import { type NotificationAuditType } from "@/lib/notifications/manual/types";
import { type AppNotification, type NotificationDeliveryStatus } from "@/types/premium";
import { type PlayerDirectoryItem } from "@/types/players";
import { type AccountUser } from "@/types/account";
import {
  getAuditTypeGroup,
  getNotificationTypeLabel,
} from "@/lib/notifications/audit/kind";
import {
  parseNotificationReference,
  buildNotificationDetail,
} from "@/lib/notifications/audit/reference";

export interface NotificationAuditRow {
  attempts: number;
  createdAt: string;
  detail: string;
  error?: string;
  group: NotificationAuditType;
  id: string;
  notification: AppNotification;
  playerId: string;
  playerName: string;
  referenceId: string;
  status: NotificationDeliveryStatus;
  title: string;
  typeLabel: string;
  userId: string;
}

export function buildNotificationAuditRows(
  notifications: AppNotification[],
  players: PlayerDirectoryItem[],
  accounts: AccountUser[],
) {
  const playersById = new Map(players.map((player) => [player.id, player]));
  const accountsByUserId = new Map(accounts.map((account) => [account.userId, account]));
  const accountsByPlayerId = new Map(
    accounts.flatMap((account) =>
      account.playerId ? [[account.playerId, account] as const] : [],
    ),
  );

  return notifications
    .map((notification): NotificationAuditRow => {
      const group = getAuditTypeGroup(notification);
      const parsed = parseNotificationReference(notification);
      const userId =
        notification.recipientUserId ?? notification.targetUserId ?? parsed.userId ?? "-";
      const playerId =
        notification.recipientPlayerId ??
        notification.targetPlayerId ??
        parsed.playerId ??
        accountsByUserId.get(userId)?.playerId ??
        "-";
      const account =
        accountsByUserId.get(userId) ??
        (playerId !== "-" ? accountsByPlayerId.get(playerId) : undefined);
      const player = playerId !== "-" ? playersById.get(playerId) : undefined;

      return {
        attempts: notification.deliveryAttempts ?? 0,
        createdAt: notification.createdAt,
        detail: buildNotificationDetail(notification, parsed),
        error: notification.deliveryError,
        group,
        id: notification.id,
        notification,
        playerId,
        playerName:
          notification.recipientName ?? account?.name ?? player?.name ?? "Sin jugador",
        referenceId: notification.referenceId ?? "",
        status: notification.deliveryStatus,
        title: notification.title,
        typeLabel: getNotificationTypeLabel(notification),
        userId,
      };
    })
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
    );
}
