import "server-only";
import { type AppNotification } from "@/types/premium";
import { formatPeriod } from "@/lib/notifications/format-period";
import { getArgentinaDateIso } from "@/lib/notifications/date";

const PUSH_REMINDER_INTERVAL_DAYS = 3;

/** Indexa los recordatorios entregados en las últimas 72 horas una sola vez por ejecución. */
export function recentReminderPlayers(notifications: AppNotification[], period: string) {
  const cutoff = Date.now() - PUSH_REMINDER_INTERVAL_DAYS * 24 * 60 * 60 * 1000;
  const recent = new Set<string>();
  for (const notice of notifications) {
    if (
      notice.targetPlayerId &&
      notice.period === period &&
      notice.notificationKind === "fee-reminder" &&
      notice.deliveryStatus === "sent" &&
      Date.parse(notice.createdAt) >= cutoff
    )
      recent.add(notice.targetPlayerId);
  }
  return recent;
}

export function buildPendingFeeNotificationMessage(
  playerName: string,
  fee: string,
  period: string,
) {
  return `Hola, ${playerName}. Tenés vencida la cuota de ${formatPeriod(
    period,
  )}. El monto es ${fee}. Hacé el pago y registralo en la app para dejarla al día.`;
}

export function buildPendingFeeReferenceId(playerId: string, period: string) {
  return `fee-reminder:${playerId}:${period}:${getArgentinaDateIso()}`;
}
