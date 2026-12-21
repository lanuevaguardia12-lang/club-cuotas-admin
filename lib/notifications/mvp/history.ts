import "server-only";
import { type PlayerOfMatchNotificationStage } from "@/lib/notifications/mvp/types";
import { type AppNotification } from "@/types/premium";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { getTimestamp } from "@/lib/notifications/mvp/timing";

const RECENT_NOTIFICATION_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;

export function getMvpReferenceId(
  userId: string,
  matchId: string,
  stage: PlayerOfMatchNotificationStage,
) {
  return `mvp:${stage}:${userId}:${matchId}`;
}

export function getLegacyMvpReferenceId(userId: string, matchId: string) {
  return `mvp:${userId}:${matchId}`;
}

export function findLatestMvpNotificationForMatch(
  notifications: AppNotification[],
  userId: string,
  playerId: string | undefined,
  match: PlayerOfMatchMatch,
) {
  let latest: AppNotification | undefined;
  for (const notice of notifications) {
    if (
      !isDeliveredNotificationRecord(notice) ||
      !isNotificationTargetedToPlayer(notice, userId, playerId) ||
      !isMvpNotification(notice) ||
      !doesNotificationReferenceMatch(notice, match)
    )
      continue;
    if (!latest || getTimestamp(notice.createdAt) > getTimestamp(latest.createdAt))
      latest = notice;
  }
  return latest;
}

function isNotificationTargetedToPlayer(
  notification: AppNotification,
  userId: string,
  playerId: string | undefined,
) {
  if (notification.notificationKind === "mvp" && notification.targetUserId)
    return notification.targetUserId === userId;
  return (
    notification.targetUserId === userId ||
    notification.targetPlayerId === userId ||
    (Boolean(playerId) && notification.targetPlayerId === playerId)
  );
}

function isMvpNotification(notification: AppNotification) {
  const title = normalizeNotificationText(notification.title);

  return (
    title.includes("mvp") ||
    notification.url === "/player-of-match" ||
    notification.referenceId?.startsWith("mvp:") === true
  );
}

function doesNotificationReferenceMatch(
  notification: AppNotification,
  match: PlayerOfMatchMatch,
) {
  if (notification.referenceId?.includes(match.id)) {
    return true;
  }

  const message = normalizeNotificationText(notification.message);
  const rival = normalizeNotificationText(match.rival);

  return Boolean(rival && message.includes(rival));
}

function normalizeNotificationText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function groupLatestNotificationByReferenceId(notifications: AppNotification[]) {
  const latestByReferenceId = new Map<string, AppNotification>();

  for (const notification of notifications) {
    if (!notification.referenceId) {
      continue;
    }

    const current = latestByReferenceId.get(notification.referenceId);

    if (
      !current ||
      getTimestamp(notification.createdAt) > getTimestamp(current.createdAt)
    ) {
      latestByReferenceId.set(notification.referenceId, notification);
    }
  }

  return latestByReferenceId;
}

export function isDeliveredNotificationRecord(notification: AppNotification) {
  return (
    notification.deliveryStatus === "created" || notification.deliveryStatus === "sent"
  );
}

export function isRecentMvpReminder(notification?: AppNotification) {
  if (!notification) {
    return false;
  }

  const timestamp = getTimestamp(notification.createdAt);

  return timestamp > 0 && Date.now() - timestamp < RECENT_NOTIFICATION_WINDOW_MS;
}
