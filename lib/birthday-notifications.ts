import "server-only";
import { systemAuditActor } from "@/lib/audit";
import { type AuditActor } from "@/types/premium";
import { getDataService } from "@/services/data-service";
import { getArgentinaDateIso } from "@/lib/notifications/date";
import { loadNotificationHistory } from "@/lib/notifications/history";
import {
  buildBirthdayPeople,
  isBirthdayOnDate,
} from "@/lib/notifications/birthday/people";
import {
  groupRecipientsByUser,
  isSamePerson,
} from "@/lib/notifications/birthday/recipients";
import {
  isDeliveredBirthdayNotificationRecord,
  getBirthdayReferenceId,
  buildBirthdayNotificationContent,
  buildBirthdayDetail,
} from "@/lib/notifications/birthday/content";
import { deliverPush } from "@/lib/notifications/deliver-push";
import { recordDelivery } from "@/lib/notifications/record-delivery";
import { getErrorMessage } from "@/lib/notifications/unknown-error";
import { logServerError } from "@/lib/log-server-error";

export interface SendBirthdayNotificationsResult {
  birthdays: number;
  date: string;
  failed: number;
  notificationRecordsFailed: number;
  sent: number;
  skipped: number;
  targetPlayerId?: string;
  targetUserId?: string;
  users: number;
}

export async function sendBirthdayNotifications({
  actor = systemAuditActor,
  dateIso,
  ignoreAlreadyNotified = false,
  now = new Date(),
  targetPlayerId,
  targetUserId,
}: {
  actor?: AuditActor;
  dateIso?: string;
  ignoreAlreadyNotified?: boolean;
  now?: Date;
  targetPlayerId?: string;
  targetUserId?: string;
} = {}): Promise<SendBirthdayNotificationsResult> {
  const dataService = getDataService();
  const targetDate = dateIso ?? getArgentinaDateIso(now);
  const [accountUsers, playersData, subscriptions, notifications] = await Promise.all([
    dataService.getAccountUsers().catch((error) => {
      logServerError("notification.source_failed", error);
      return [];
    }),
    dataService.getPlayersData().catch((error) => {
      logServerError("notification.source_failed", error);
      return { players: [] };
    }),
    dataService.getPushSubscriptions(),
    loadNotificationHistory(dataService, ignoreAlreadyNotified),
  ]);
  const people = buildBirthdayPeople(accountUsers, playersData.players);
  const birthdayPeople = people
    .filter((person) => isBirthdayOnDate(person.birthDate, targetDate))
    .filter((person) => {
      if (targetUserId && person.userId !== targetUserId) {
        return false;
      }

      return !(targetPlayerId && person.playerId !== targetPlayerId);
    });
  const recipients = groupRecipientsByUser({
    accountUsers,
    people,
    players: playersData.players,
    subscriptions,
  });
  const alreadyRecorded = new Set(
    notifications
      .map((notification) => notification.referenceId)
      .filter((referenceId): referenceId is string => Boolean(referenceId)),
  );
  const alreadyDelivered = new Set(
    notifications
      .filter(isDeliveredBirthdayNotificationRecord)
      .map((notification) => notification.referenceId)
      .filter((referenceId): referenceId is string => Boolean(referenceId)),
  );
  const notifiedThisRun = new Set<string>();
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let notificationRecordsFailed = 0;

  for (const birthdayPerson of birthdayPeople) {
    for (const recipient of recipients.values()) {
      const self = isSamePerson(recipient, birthdayPerson);
      const referenceId = getBirthdayReferenceId({
        birthdayPersonId: birthdayPerson.id,
        dateIso: targetDate,
        recipientUserId: recipient.userId,
        self,
      });

      if (
        (!ignoreAlreadyNotified && alreadyDelivered.has(referenceId)) ||
        notifiedThisRun.has(referenceId)
      ) {
        skipped += 1;
        continue;
      }

      const notification = buildBirthdayNotificationContent(birthdayPerson, self);

      const url = self ? "/account" : "/";
      const delivery = await deliverPush(dataService, recipient.subscriptions, {
        title: notification.title,
        body: notification.message,
        tag: referenceId,
        url,
      });
      sent += delivery.sent;
      failed += delivery.failed;
      if (delivery.status === "no_subscription") skipped++;
      const saved = await recordDelivery(
        dataService,
        alreadyRecorded,
        notifiedThisRun,
        recipient.role,
        {
          ...notification,
          referenceId,
          url,
          matchLabel: buildBirthdayDetail(birthdayPerson, targetDate, self),
          notificationKind: "birthday",
          recipientName: recipient.name,
          recipientPlayerId: recipient.playerId,
          recipientUserId: recipient.userId,
          deliveryStatus: delivery.status,
          deliveryAttempts: delivery.attempts,
          deliveryError:
            delivery.status === "failed"
              ? getErrorMessage(delivery.lastError) ||
                "No se pudo enviar el push de cumpleaños."
              : undefined,
        },
      );
      if (saved === "failed") notificationRecordsFailed++;
    }
  }

  await dataService
    .recordAuditEvent({
      actor,
      action: "notification.created",
      entityType: "notification",
      entityId: targetDate,
      summary: `Cron envio ${sent} push de cumpleaños para ${targetDate}.`,
      metadata: {
        birthdays: birthdayPeople.length,
        failed,
        notificationRecordsFailed,
        sent,
        skipped,
        targetPlayerId: targetPlayerId ?? null,
        targetUserId: targetUserId ?? null,
        users: recipients.size,
      },
    })
    .catch((error) => logServerError("notification.audit_failed", error));

  return {
    birthdays: birthdayPeople.length,
    date: targetDate,
    failed,
    notificationRecordsFailed,
    sent,
    skipped,
    targetPlayerId,
    targetUserId,
    users: recipients.size,
  };
}
