import "server-only";
import { type AuditActor } from "@/types/premium";
import { getDataService } from "@/services/data-service";
import { loadNotificationHistory } from "@/lib/notifications/history";
import {
  recentReminderPlayers,
  buildPendingFeeNotificationMessage,
  buildPendingFeeReferenceId,
} from "@/lib/notifications/fees/reminder";
import { playerDevices } from "@/lib/notifications/subscriptions";
import {
  buildDefinedFeeReferenceId,
  indexFeeReferences,
} from "@/lib/notifications/fees/references";
import { deliverFee } from "@/lib/notifications/fees/deliver";
import { logServerError } from "@/lib/log-server-error";

const OVERDUE_FEE_NOTIFICATION_TITLE = "Cuota vencida";

export async function sendPendingFeePushNotifications({
  actor,
  period,
  trigger,
}: {
  actor: AuditActor;
  period: string;
  trigger: "cron" | "manual";
}) {
  const dataService = getDataService();
  const [dashboard, feeCalculatorData, notifications] = await Promise.all([
    dataService.getDashboardData(period),
    dataService.getFeeCalculatorData(period),
    loadNotificationHistory(dataService, false),
  ]);
  const existingReferenceIds = indexFeeReferences(notifications);
  const emptyResult = {
    definedNotificationsBackfilled: 0,
    failed: 0,
    notificationRecordsFailed: 0,
    notificationsCreated: 0,
    period,
    sent: 0,
    skippedNoDefinedNotification: 0,
    skippedNoPush: 0,
    skippedUndefined: false,
    throttled: 0,
    totalPending: 0,
  };

  if (feeCalculatorData.summary.quotaStatus !== "defined") {
    await dataService.recordAuditEvent({
      actor,
      action: "reminder.sent",
      entityType: "reminder",
      entityId: period,
      summary: `${trigger === "cron" ? "Cron" : "Admin"} no envio cuotas pendientes porque la cuota de ${period} no esta definida.`,
      metadata: {
        period,
        skippedUndefined: true,
        trigger,
      },
    });

    return {
      ...emptyResult,
      skippedUndefined: true,
    };
  }

  const activePlayerIds = new Set(
    feeCalculatorData.players
      .filter((player) => player.status === "active")
      .map((player) => player.id),
  );
  const chargedPlayerIds = new Set(
    feeCalculatorData.playerCalculations
      .filter(
        (calculation) =>
          activePlayerIds.has(calculation.playerId) && calculation.finalQuota > 0,
      )
      .map((calculation) => calculation.playerId),
  );
  const pendingPlayers = dashboard.players.filter(
    (player) => player.status !== "paid" && chargedPlayerIds.has(player.id),
  );
  const recent =
    trigger === "cron" ? recentReminderPlayers(notifications, period) : new Set<string>();
  const targetPlayers = pendingPlayers.filter((player) => !recent.has(player.id));
  const throttled = pendingPlayers.length - targetPlayers.length;
  const devicesFor = playerDevices(dataService);
  let sent = 0;
  let notificationsCreated = 0;
  let notificationRecordsFailed = 0;
  let skippedNoDefinedNotification = 0;
  let skippedNoPush = 0;
  let failed = 0;
  for (const player of targetPlayers) {
    if (!existingReferenceIds.has(buildDefinedFeeReferenceId(player.id, period))) {
      skippedNoDefinedNotification += 1;
      continue;
    }

    const subscriptions = await devicesFor(player.id);
    const message = buildPendingFeeNotificationMessage(player.name, player.fee, period);
    const referenceId = buildPendingFeeReferenceId(player.id, period);
    const delivery = await deliverFee(dataService, subscriptions, {
      title: OVERDUE_FEE_NOTIFICATION_TITLE,
      body: message,
      tag: `fee-reminder-${player.id}-${period}`,
      url: "/mi-cuota",
    });
    const { deliveryStatus, deliveryError } = delivery;
    sent += delivery.sent;
    failed += delivery.failed;
    if (deliveryStatus === "no_subscription") skippedNoPush++;
    if (!existingReferenceIds.has(referenceId)) {
      try {
        await dataService.createNotification({
          title: OVERDUE_FEE_NOTIFICATION_TITLE,
          message,
          type: deliveryStatus === "failed" ? "danger" : "warning",
          targetRole: "player",
          targetPlayerId: player.id,
          referenceId,
          url: "/mi-cuota",
          deliveryAttempts: subscriptions.length,
          deliveryError,
          deliveryStatus,
          notificationKind: "fee-reminder",
          period,
          recipientName: player.name,
          recipientPlayerId: player.id,
        });
        existingReferenceIds.add(referenceId);
        notificationsCreated += 1;
      } catch (error) {
        logServerError("notification.record_failed", error);
        notificationRecordsFailed += 1;
      }
    }

    if (delivery.sent > 0) {
      await dataService.createReminderJob({
        scheduledFor: new Date().toISOString(),
        period,
        playerId: player.id,
        playerName: player.name,
        phone: player.phone,
        paymentStatus: player.status,
        message,
        status: "sent",
      });
    }
  }

  await dataService.recordAuditEvent({
    actor,
    action: "reminder.sent",
    entityType: "reminder",
    entityId: period,
    summary: `${trigger === "cron" ? "Cron" : "Admin"} envio ${sent} push de cuota para ${period}.`,
    metadata: {
      failed,
      notificationRecordsFailed,
      notificationsCreated,
      period,
      sent,
      skippedNoDefinedNotification,
      skippedNoPush,
      throttled,
      trigger,
    },
  });

  return {
    definedNotificationsBackfilled: 0,
    failed,
    notificationRecordsFailed,
    notificationsCreated,
    period,
    sent,
    skippedNoDefinedNotification,
    skippedNoPush,
    throttled,
    totalPending: pendingPlayers.length,
  };
}
