import "server-only";
import { type AuditActor } from "@/types/premium";
import {
  type PlayerOfMatchNotificationStageInput,
  type SendOpenPlayerOfMatchNotificationsResult,
  type PlayerOfMatchNotificationDetail,
} from "@/lib/notifications/mvp/types";
import { getDataService } from "@/services/data-service";
import { loadNotificationHistory } from "@/lib/notifications/history";
import { buildNotificationRecipients } from "@/lib/notifications/mvp/recipients";
import { logServerError } from "@/lib/log-server-error";
import {
  isEligiblePlayerOfMatchReminderMatch,
  resolveNotificationStage,
} from "@/lib/notifications/mvp/timing";
import { countRecipientsWithSubscriptions } from "@/lib/notifications/subscriptions";
import {
  groupLatestNotificationByReferenceId,
  isDeliveredNotificationRecord,
  findLatestMvpNotificationForMatch,
  isRecentMvpReminder,
  getMvpReferenceId,
  getLegacyMvpReferenceId,
} from "@/lib/notifications/mvp/history";
import {
  createNotificationDetail,
  pushUniqueReason,
  pushUniqueId,
} from "@/lib/notifications/mvp/detail";
import {
  buildRecipientNotificationMatches,
  getNoPendingMatchReasons,
} from "@/lib/notifications/mvp/eligibility";
import {
  buildMvpNotificationContent,
  formatMvpMatchLabel,
} from "@/lib/notifications/mvp/message";
import { deliverPush } from "@/lib/notifications/deliver-push";
import { recordDelivery } from "@/lib/notifications/record-delivery";
import { deliveryFields } from "@/lib/notifications/delivery-fields";
import {
  buildPlayerOfMatchNotificationReport,
  summarizeNotificationReport,
} from "@/lib/notifications/mvp/report";
export { type PlayerOfMatchNotificationDetail } from "@/lib/notifications/mvp/types";
export { type PlayerOfMatchNotificationReportItem } from "@/lib/notifications/mvp/types";
export { type PlayerOfMatchNotificationReport } from "@/lib/notifications/mvp/types";
export { type SendOpenPlayerOfMatchNotificationsResult } from "@/lib/notifications/mvp/types";
export { expirePlayerOfMatchCache } from "@/lib/notifications/mvp/cache";

export async function sendOpenPlayerOfMatchNotifications({
  actor,
  includeDetails = false,
  ignoreAlreadyNotified = false,
  notificationStage,
  targetPlayerId,
  targetUserId,
  trigger,
}: {
  actor: AuditActor;
  includeDetails?: boolean;
  ignoreAlreadyNotified?: boolean;
  notificationStage?: PlayerOfMatchNotificationStageInput;
  targetPlayerId?: string;
  targetUserId?: string;
  trigger: "cron" | "match-update" | "match-registration" | "manual";
}): Promise<SendOpenPlayerOfMatchNotificationsResult> {
  const dataService = getDataService();
  const [subscriptions, notifications] = await Promise.all([
    dataService.getPushSubscriptions(),
    loadNotificationHistory(dataService, ignoreAlreadyNotified && !includeDetails),
  ]);
  const recipients = await buildNotificationRecipients({
    dataService,
    subscriptions,
    targetPlayerId,
    targetUserId,
  });
  const globalData = await dataService
    .getPlayerOfMatchData("mvp-notification-system")
    .catch((error) => {
      logServerError("notification.player_data_failed", error);
      return null;
    });
  const globalEligibleMatches =
    globalData?.matches.filter(isEligiblePlayerOfMatchReminderMatch) ?? [];
  const subscriptionUsers = countRecipientsWithSubscriptions(recipients);
  const lastNotificationsByReferenceId = groupLatestNotificationByReferenceId(
    notifications.filter(isDeliveredNotificationRecord),
  );
  const recordedReferenceIds = new Set(
    notifications
      .map((notification) => notification.referenceId)
      .filter((referenceId): referenceId is string => Boolean(referenceId)),
  );
  const notifiedThisRun = new Set<string>();
  const recordedThisRun = new Set<string>();
  const pendingMatchIds = new Set<string>();
  const details: PlayerOfMatchNotificationDetail[] = [];
  let sent = 0;
  let skipped = 0;
  let skippedAlreadyNotified = 0;
  let skippedNoPendingMatches = 0;
  let skippedNoSubscriptions = 0;
  let failed = 0;
  let notificationRecordsFailed = 0;
  let userDataFailed = 0;

  for (const recipient of recipients.values()) {
    const { role = "player", userId, userSubscriptions } = recipient;
    const userPlayerId = recipient.playerId ?? userSubscriptions[0]?.playerId;
    const detail = createNotificationDetail(
      userId,
      userPlayerId,
      userSubscriptions,
      recipient.userName,
      role,
    );
    const data = await dataService
      .getPlayerOfMatchData(userId, userPlayerId)
      .catch((error) => {
        logServerError("notification.player_data_failed", error);
        userDataFailed += 1;
        detail.reasons.push("user-data-failed");
        return null;
      });

    if (!data) {
      details.push(detail);
      continue;
    }

    const notificationMatches = buildRecipientNotificationMatches(
      globalEligibleMatches,
      data.matches,
    );
    const eligibleMatches = notificationMatches.filter(
      isEligiblePlayerOfMatchReminderMatch,
    );
    const alreadyVotedMatches = eligibleMatches.filter((match) => match.userVote);
    const pendingMatches = eligibleMatches.filter((match) => !match.userVote);
    if (includeDetails) {
      for (const match of notificationMatches) {
        const latest = findLatestMvpNotificationForMatch(
          notifications,
          userId,
          userPlayerId,
          match,
        );
        if (latest) detail.notifiedMatchIds.push(match.id);
        if (isRecentMvpReminder(latest)) detail.recentNotificationMatchIds.push(match.id);
      }
    }

    detail.alreadyVotedMatchIds = alreadyVotedMatches.map((match) => match.id);
    detail.eligibleMatchIds = eligibleMatches.map((match) => match.id);
    detail.pendingMatches = pendingMatches.length;
    detail.matchIds = pendingMatches.map((match) => match.id);
    detail.missingNotificationMatchIds = eligibleMatches
      .filter((match) => !detail.notifiedMatchIds.includes(match.id))
      .map((match) => match.id);

    if (pendingMatches.length === 0) {
      skipped += 1;
      skippedNoPendingMatches += 1;
      detail.skipped += 1;
      detail.reasons.push(...getNoPendingMatchReasons(notificationMatches));
      details.push(detail);
      continue;
    }

    for (const match of pendingMatches) {
      const stage = resolveNotificationStage(match, trigger, notificationStage);

      if (!stage) {
        skipped += 1;
        detail.skipped += 1;
        pushUniqueReason(detail, "reminder-stage-not-due");
        continue;
      }

      pendingMatchIds.add(match.id);
      const referenceId = getMvpReferenceId(userId, match.id, stage);
      const lastNotification =
        lastNotificationsByReferenceId.get(referenceId) ??
        (stage === "opening"
          ? lastNotificationsByReferenceId.get(getLegacyMvpReferenceId(userId, match.id))
          : undefined);

      if (
        (!ignoreAlreadyNotified && lastNotification) ||
        notifiedThisRun.has(referenceId)
      ) {
        skipped += 1;
        skippedAlreadyNotified += 1;
        detail.skipped += 1;
        pushUniqueReason(detail, "already-notified");
        pushUniqueId(detail.skippedAlreadyNotifiedMatchIds, match.id);
        continue;
      }

      const notification = buildMvpNotificationContent(match, stage);

      const delivery = await deliverPush(dataService, userSubscriptions, {
        title: notification.title,
        body: notification.message,
        tag: `mvp-${stage}-${userId}-${match.id}`,
        url: "/player-of-match",
      });
      sent += delivery.sent;
      failed += delivery.failed;
      detail.sent += delivery.sent;
      detail.failed += delivery.failed;
      if (delivery.failed) pushUniqueId(detail.failedMatchIds, match.id);
      if (delivery.status === "no_subscription") {
        skipped++;
        skippedNoSubscriptions++;
        detail.skipped++;
        pushUniqueReason(detail, "no-active-subscription");
      }
      if (delivery.sent) {
        notifiedThisRun.add(referenceId);
        pushUniqueId(detail.sentMatchIds, match.id);
      }
      const saved = await recordDelivery(
        dataService,
        recordedReferenceIds,
        recordedThisRun,
        role,
        {
          ...notification,
          referenceId,
          url: "/player-of-match",
          matchId: match.id,
          matchLabel: formatMvpMatchLabel(match),
          notificationKind: "mvp",
          recipientName: recipient.userName,
          recipientPlayerId: userPlayerId,
          recipientUserId: userId,
          ...deliveryFields(delivery),
        },
      );
      if (saved === "failed") notificationRecordsFailed++;
      if (saved === "created" && delivery.sent)
        pushUniqueId(detail.notifiedMatchIds, match.id);
    }

    details.push(detail);
  }
  const report = includeDetails
    ? buildPlayerOfMatchNotificationReport(details)
    : undefined;

  await dataService
    .recordAuditEvent({
      actor,
      action: "notification.created",
      entityType: "notification",
      entityId: "player-of-match",
      summary: `${trigger} envio ${sent} push de MVP.`,
      metadata: {
        failed,
        ignoreAlreadyNotified,
        includeDetails,
        matches: pendingMatchIds.size,
        notificationStage: notificationStage ?? null,
        notificationRecordsFailed,
        reportSummary: report
          ? JSON.stringify(summarizeNotificationReport(report))
          : null,
        sent,
        skipped,
        skippedAlreadyNotified,
        skippedNoPendingMatches,
        skippedNoSubscriptions,
        targetPlayerId: targetPlayerId ?? null,
        targetUserId: targetUserId ?? null,
        trigger,
        userDataFailed,
        users: subscriptionUsers,
      },
    })
    .catch((error) => logServerError("notification.audit_failed", error));

  return {
    ...(includeDetails ? { details, report } : {}),
    failed,
    matches: pendingMatchIds.size,
    notificationRecordsFailed,
    sent,
    skipped,
    skippedAlreadyNotified,
    skippedNoPendingMatches,
    skippedNoSubscriptions,
    targetPlayerId,
    targetUserId,
    userDataFailed,
    users: subscriptionUsers,
  };
}
