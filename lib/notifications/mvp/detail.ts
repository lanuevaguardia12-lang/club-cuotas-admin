import "server-only";
import { type PushSubscriptionRecord } from "@/types/premium";
import { type AuthRole } from "@/types/auth";
import { type PlayerOfMatchNotificationDetail } from "@/lib/notifications/mvp/types";

export function createNotificationDetail(
  userId: string,
  playerId: string | undefined,
  subscriptions: PushSubscriptionRecord[],
  userName?: string,
  role?: AuthRole,
): PlayerOfMatchNotificationDetail {
  return {
    alreadyVotedMatchIds: [],
    eligibleMatchIds: [],
    failed: 0,
    failedMatchIds: [],
    matchIds: [],
    missingNotificationMatchIds: [],
    notifiedMatchIds: [],
    pendingMatches: 0,
    playerId,
    recentNotificationMatchIds: [],
    reasons: [],
    role,
    sent: 0,
    sentMatchIds: [],
    skipped: 0,
    skippedAlreadyNotifiedMatchIds: [],
    subscriptionCount: subscriptions.length,
    userId,
    userName,
  };
}

export function pushUniqueReason(
  detail: PlayerOfMatchNotificationDetail,
  reason: string,
) {
  if (!detail.reasons.includes(reason)) {
    detail.reasons.push(reason);
  }
}

export function pushUniqueId(values: string[], value: string) {
  if (!values.includes(value)) {
    values.push(value);
  }
}
