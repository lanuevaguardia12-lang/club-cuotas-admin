import "server-only";
import { type AuditActor } from "@/types/premium";
import { getDataService } from "@/services/data-service";
import { loadNotificationHistory } from "@/lib/notifications/history";
import { playerDevices } from "@/lib/notifications/subscriptions";
import {
  buildDefinedFeeReferenceId,
  indexFeeReferences,
} from "@/lib/notifications/fees/references";
import { buildDefinedFeeNotificationMessage } from "@/lib/notifications/fees/message";
import { deliverFee } from "@/lib/notifications/fees/deliver";
import { logServerError } from "@/lib/log-server-error";
export { buildDefinedFeeReferenceId } from "@/lib/notifications/fees/references";

const NEW_FEE_NOTIFICATION_TITLE = "Nueva cuota definida";

const NEW_FEE_NOTIFICATION_URL = "/mi-cuota";

export interface SendDefinedFeeNotificationsResult {
  failed: number;
  notificationsCreated: number;
  period: string;
  pushSent: number;
  skippedAlreadyNotified: number;
  skippedNoPush: number;
  skippedPaid: number;
  skippedUndefined: boolean;
  targetPlayers: number;
}

export async function sendDefinedFeeNotifications({
  actor,
  period,
  trigger,
}: {
  actor: AuditActor;
  period: string;
  trigger: "calculator" | "cron" | "manual";
}): Promise<SendDefinedFeeNotificationsResult> {
  const dataService = getDataService();
  const [dashboard, feeCalculatorData, notifications] = await Promise.all([
    dataService.getDashboardData(period),
    dataService.getFeeCalculatorData(period),
    loadNotificationHistory(dataService, false),
  ]);

  if (feeCalculatorData.summary.quotaStatus !== "defined") {
    return buildEmptyResult(period, { skippedUndefined: true });
  }

  const activePlayerIds = new Set(
    feeCalculatorData.players
      .filter((player) => player.status === "active")
      .map((player) => player.id),
  );
  const paidPlayerIds = new Set(
    dashboard.players
      .filter((player) => player.status === "paid")
      .map((player) => player.id),
  );
  const existingReferenceIds = indexFeeReferences(notifications);
  const targetCalculations = feeCalculatorData.playerCalculations.filter(
    (calculation) =>
      activePlayerIds.has(calculation.playerId) && calculation.finalQuota > 0,
  );
  const result = buildEmptyResult(period, {
    targetPlayers: targetCalculations.length,
  });

  const devicesFor = playerDevices(dataService);
  for (const calculation of targetCalculations) {
    if (paidPlayerIds.has(calculation.playerId)) {
      result.skippedPaid += 1;
      continue;
    }

    const referenceId = buildDefinedFeeReferenceId(calculation.playerId, period);

    if (existingReferenceIds.has(referenceId)) {
      result.skippedAlreadyNotified += 1;
      continue;
    }

    const message = buildDefinedFeeNotificationMessage(calculation, period);
    const subscriptions = await devicesFor(calculation.playerId);
    const { sent, failed, deliveryStatus, deliveryError } = await deliverFee(
      dataService,
      subscriptions,
      {
        title: NEW_FEE_NOTIFICATION_TITLE,
        body: message,
        tag: referenceId,
        url: NEW_FEE_NOTIFICATION_URL,
      },
    );
    result.pushSent += sent;
    result.failed += failed;
    if (deliveryStatus === "no_subscription") result.skippedNoPush++;
    await dataService.createNotification({
      title: NEW_FEE_NOTIFICATION_TITLE,
      message,
      type: deliveryStatus === "failed" ? "danger" : "info",
      targetRole: "player",
      targetPlayerId: calculation.playerId,
      referenceId,
      url: NEW_FEE_NOTIFICATION_URL,
      deliveryAttempts: subscriptions.length,
      deliveryError,
      deliveryStatus,
      notificationKind: "fee-defined",
      period,
      recipientName: calculation.playerName,
      recipientPlayerId: calculation.playerId,
    });
    existingReferenceIds.add(referenceId);
    result.notificationsCreated += 1;
  }

  if (result.notificationsCreated > 0 || result.pushSent > 0 || result.failed > 0) {
    await dataService
      .recordAuditEvent({
        actor,
        action: "notification.created",
        entityType: "notification",
        entityId: `fee-defined:${period}`,
        summary: `${trigger} genero ${result.notificationsCreated} notificaciones de cuota definida para ${period}.`,
        metadata: {
          failed: result.failed,
          notificationsCreated: result.notificationsCreated,
          period,
          pushSent: result.pushSent,
          skippedAlreadyNotified: result.skippedAlreadyNotified,
          skippedNoPush: result.skippedNoPush,
          skippedPaid: result.skippedPaid,
          targetPlayers: result.targetPlayers,
          trigger,
        },
      })
      .catch((error) => logServerError("notification.audit_failed", error));
  }

  return result;
}

function buildEmptyResult(
  period: string,
  overrides: Partial<SendDefinedFeeNotificationsResult> = {},
): SendDefinedFeeNotificationsResult {
  return {
    failed: 0,
    notificationsCreated: 0,
    period,
    pushSent: 0,
    skippedAlreadyNotified: 0,
    skippedNoPush: 0,
    skippedPaid: 0,
    skippedUndefined: false,
    targetPlayers: 0,
    ...overrides,
  };
}
