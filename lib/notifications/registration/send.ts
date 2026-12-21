import "server-only";
import { getRivalName } from "@/lib/notifications/fixture";
import { systemAuditActor } from "@/lib/audit";
import {
  type SendCoachMatchRegistrationNotificationInput,
  type SendCoachMatchRegistrationNotificationResult,
} from "@/lib/notifications/registration/types";
import { getDataService } from "@/services/data-service";
import { type AccountUser } from "@/types/account";
import { type PushSubscriptionRecord } from "@/types/premium";
import { loadNotificationHistory } from "@/lib/notifications/history";
import { groupSubscriptionsByUser } from "@/lib/notifications/subscriptions";
import {
  formatMatchLabel,
  getCoachMatchRegistrationReferenceId,
  hasAlreadyNotifiedCoachForMatchOnDate,
} from "@/lib/notifications/registration/references";
import { deliverPush } from "@/lib/notifications/deliver-push";
import { recordDelivery } from "@/lib/notifications/record-delivery";
import { getErrorMessage } from "@/lib/notifications/unknown-error";
import { logServerError } from "@/lib/log-server-error";

export async function sendCoachMatchRegistrationNotification({
  actor = systemAuditActor,
  ignoreAlreadyNotified = false,
  match,
  notificationDate,
}: SendCoachMatchRegistrationNotificationInput): Promise<SendCoachMatchRegistrationNotificationResult> {
  const dataService = getDataService();
  const [accountUsers, subscriptions, notifications] = await Promise.all([
    dataService.getAccountUsers().catch((error) => {
      logServerError("notification.source_failed", error);
      return [] as AccountUser[];
    }),
    dataService.getPushSubscriptions().catch((error) => {
      logServerError("notification.source_failed", error);
      return [] as PushSubscriptionRecord[];
    }),
    loadNotificationHistory(dataService, ignoreAlreadyNotified),
  ]);
  const coaches = accountUsers.filter((user) => user.role === "coach");
  const subscriptionsByUser = groupSubscriptionsByUser(subscriptions);
  const alreadyRecorded = new Set(
    notifications
      .map((notification) => notification.referenceId)
      .filter((referenceId): referenceId is string => Boolean(referenceId)),
  );
  const notifiedThisRun = new Set<string>();
  const rival = getRivalName(match);
  const matchLabel = formatMatchLabel(match);
  const notification = {
    message: `Che, tenés que cargar los jugadores que ingresaron en el partido vs ${rival}.`,
    title: "Cargar jugadores",
    url: "/fixture",
  };
  let sent = 0;
  let skipped = 0;
  let skippedAlreadyNotified = 0;
  let skippedNoSubscriptions = 0;
  let failed = 0;
  let notificationRecordsFailed = 0;

  for (const coach of coaches) {
    const referenceId = getCoachMatchRegistrationReferenceId(
      coach.userId,
      match,
      notificationDate,
    );
    const userSubscriptions = subscriptionsByUser.get(coach.userId) ?? [];

    if (
      (!ignoreAlreadyNotified &&
        hasAlreadyNotifiedCoachForMatchOnDate({
          match,
          notificationDate,
          notifications,
          referenceId,
          userId: coach.userId,
        })) ||
      notifiedThisRun.has(referenceId)
    ) {
      skipped += 1;
      skippedAlreadyNotified += 1;
      continue;
    }

    const delivery = await deliverPush(dataService, userSubscriptions, {
      title: notification.title,
      body: notification.message,
      tag: referenceId,
      url: notification.url,
    });
    sent += delivery.sent;
    failed += delivery.failed;
    if (delivery.status === "no_subscription") {
      skipped++;
      skippedNoSubscriptions++;
    }
    const saved = await recordDelivery(
      dataService,
      alreadyRecorded,
      notifiedThisRun,
      "coach",
      {
        ...notification,
        referenceId,
        matchId: match.id,
        matchLabel,
        notificationKind: "match-registration",
        recipientName: coach.name,
        recipientPlayerId: coach.playerId,
        recipientUserId: coach.userId,
        deliveryStatus: delivery.status,
        deliveryAttempts: delivery.attempts,
        deliveryError:
          delivery.status === "failed"
            ? getErrorMessage(delivery.lastError) || "No se pudo enviar el push al DT."
            : undefined,
      },
    );
    if (saved === "failed") notificationRecordsFailed++;
  }

  await dataService
    .recordAuditEvent({
      actor,
      action: "notification.created",
      entityType: "notification",
      entityId: match.id,
      summary: `Se notifico al DT para registrar jugadores vs ${rival}.`,
      metadata: {
        coaches: coaches.length,
        failed,
        matchId: match.id,
        matchLabel,
        notificationRecordsFailed,
        registered: false,
        sent,
        skipped,
        skippedAlreadyNotified,
        skippedNoSubscriptions,
      },
    })
    .catch((error) => logServerError("notification.audit_failed", error));

  return {
    coaches: coaches.length,
    failed,
    matchId: match.id,
    matchLabel,
    notificationRecordsFailed,
    registered: false,
    sent,
    skipped,
    skippedAlreadyNotified,
    skippedNoSubscriptions,
  };
}
