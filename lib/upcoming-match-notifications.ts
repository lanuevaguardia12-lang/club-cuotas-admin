import "server-only";
import { getRivalName } from "@/lib/notifications/fixture";
import { systemAuditActor } from "@/lib/audit";
import { type AuditActor } from "@/types/premium";
import { getDataService } from "@/services/data-service";
import { getArgentinaDateIso } from "@/lib/notifications/date";
import {
  addDaysToDateIso,
  isDeliveredNotificationRecord,
  formatUpcomingMatchLabel,
  getUpcomingMatchReferenceId,
  getLegacyUpcomingMatchReferenceId,
} from "@/lib/notifications/upcoming/references";
import { getFixtureDataWithOverrides } from "@/lib/notifications/fixture";
import { loadNotificationHistory } from "@/lib/notifications/history";
import { getConfiguredNotificationUsers } from "@/lib/notifications/accounts";
import {
  buildPlayerUpcomingMatchRecipients,
  type UpcomingMatchNotificationRecipient,
  buildCoachUpcomingMatchRecipients,
} from "@/lib/notifications/upcoming/recipients";
import { deliverPush } from "@/lib/notifications/deliver-push";
import { recordDelivery } from "@/lib/notifications/record-delivery";
import { deliveryFields } from "@/lib/notifications/delivery-fields";
import { countRecipientsWithSubscriptions } from "@/lib/notifications/subscriptions";
import { logServerError } from "@/lib/log-server-error";

const UPCOMING_MATCH_REMINDER_DAYS = 2;

export interface SendUpcomingMatchReminderNotificationsResult {
  failed: number;
  matches: number;
  notificationRecordsFailed: number;
  sent: number;
  skipped: number;
  skippedNoSubscriptions: number;
  targetPlayerId?: string;
  targetDates: string[];
  users: number;
}

export async function sendUpcomingMatchReminderNotifications({
  actor = systemAuditActor,
  forceNextMatch = false,
  ignoreAlreadyNotified = false,
  now = new Date(),
  targetPlayerId,
}: {
  actor?: AuditActor;
  forceNextMatch?: boolean;
  ignoreAlreadyNotified?: boolean;
  now?: Date;
  targetPlayerId?: string;
} = {}): Promise<SendUpcomingMatchReminderNotificationsResult> {
  const dataService = getDataService();
  const today = getArgentinaDateIso(now);
  const targetDate = addDaysToDateIso(today, UPCOMING_MATCH_REMINDER_DAYS);
  const [fixture, subscriptions, notifications, users] = await Promise.all([
    getFixtureDataWithOverrides(dataService),
    dataService.getPushSubscriptions(),
    loadNotificationHistory(dataService, ignoreAlreadyNotified),
    getConfiguredNotificationUsers(dataService),
  ]);
  const candidateMatches = fixture.allClubMatches
    .filter(
      (match) =>
        match.status === "pending" &&
        !match.involvesBye &&
        match.competitionKind !== "friendly" &&
        typeof match.dateIso === "string" &&
        match.dateIso >= today,
    )
    .sort((left, right) => {
      const byDate = (left.dateIso ?? "").localeCompare(right.dateIso ?? "");
      return byDate || left.time.localeCompare(right.time);
    });
  const matches = forceNextMatch
    ? candidateMatches.slice(0, 1)
    : candidateMatches.filter((match) => match.dateIso === targetDate);
  const targetDates = matches.flatMap((match) => (match.dateIso ? [match.dateIso] : []));
  const playerRecipients = buildPlayerUpcomingMatchRecipients({
    subscriptions,
    targetPlayerId,
    users,
  });
  const coachRecipients = targetPlayerId
    ? new Map<string, UpcomingMatchNotificationRecipient>()
    : buildCoachUpcomingMatchRecipients({ subscriptions, users });
  const alreadyNotified = new Set(
    notifications
      .filter(isDeliveredNotificationRecord)
      .map((notification) => notification.referenceId)
      .filter((referenceId): referenceId is string => Boolean(referenceId)),
  );
  const alreadyRecorded = new Set(
    notifications
      .map((notification) => notification.referenceId)
      .filter((referenceId): referenceId is string => Boolean(referenceId)),
  );
  const notifiedThisRun = new Set<string>();
  const recordedThisRun = new Set<string>();
  let sent = 0;
  let skipped = 0;
  let skippedNoSubscriptions = 0;
  let failed = 0;
  let notificationRecordsFailed = 0;

  for (const match of matches) {
    const rival = getRivalName(match);
    const matchLabel = formatUpcomingMatchLabel(match);
    for (const recipient of [...playerRecipients.values(), ...coachRecipients.values()]) {
      const { playerId, userId, userName, userSubscriptions, role } = recipient;
      const coach = role === "coach";
      const title = coach ? "Próximo partido" : "Proximo partido";
      const message = coach
        ? `Vamos con todo: el próximo rival es ${rival}.`
        : `Prepara los botines tu proximo partido es vs ${rival}`;
      const referenceId = getUpcomingMatchReferenceId(userId, match, coach);
      if (
        (!ignoreAlreadyNotified &&
          (alreadyNotified.has(referenceId) ||
            (!coach &&
              alreadyNotified.has(getLegacyUpcomingMatchReferenceId(userId, match))))) ||
        notifiedThisRun.has(referenceId)
      ) {
        skipped++;
        continue;
      }
      const delivery = await deliverPush(dataService, userSubscriptions, {
        title,
        body: message,
        tag: referenceId,
        url: "/fixture",
      });
      sent += delivery.sent;
      failed += delivery.failed;
      if (delivery.sent) notifiedThisRun.add(referenceId);
      if (delivery.status === "no_subscription") {
        skipped++;
        skippedNoSubscriptions++;
      }
      const saved = await recordDelivery(
        dataService,
        alreadyRecorded,
        recordedThisRun,
        role,
        {
          title,
          message,
          referenceId,
          url: "/fixture",
          matchId: match.id,
          matchLabel,
          notificationKind: "upcoming-match",
          recipientName: userName,
          recipientPlayerId: playerId,
          recipientUserId: userId,
          ...deliveryFields(delivery),
        },
      );
      if (saved === "failed") notificationRecordsFailed++;
    }
  }

  const usersWithSubscriptions =
    countRecipientsWithSubscriptions(playerRecipients) +
    countRecipientsWithSubscriptions(coachRecipients);

  await dataService
    .recordAuditEvent({
      actor,
      action: "notification.created",
      entityType: "notification",
      entityId: targetDates.join(","),
      summary: `Cron envio ${sent} push de proximo partido para ${targetDates.join(
        " o ",
      )}.`,
      metadata: {
        coaches: coachRecipients.size,
        failed,
        matches: matches.length,
        notificationRecordsFailed,
        sent,
        skipped,
        skippedNoSubscriptions,
        targetDates: targetDates.join(","),
        targetPlayerId: targetPlayerId ?? null,
        users: usersWithSubscriptions,
      },
    })
    .catch((error) => logServerError("notification.audit_failed", error));

  return {
    failed,
    matches: matches.length,
    notificationRecordsFailed,
    sent,
    skipped,
    skippedNoSubscriptions,
    targetPlayerId,
    targetDates,
    users: usersWithSubscriptions,
  };
}
