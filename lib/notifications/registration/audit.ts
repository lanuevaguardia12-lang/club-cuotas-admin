import "server-only";
import { type AuditActor } from "@/types/premium";
import { type SendCoachMatchRegistrationNotificationResult } from "@/lib/notifications/registration/types";
import { getDataService } from "@/services/data-service";
import { logServerError } from "@/lib/log-server-error";

export async function recordMatchRegistrationCronAudit({
  actor,
  matchId,
  matchLabel,
  reason,
  registered,
}: {
  actor: AuditActor;
  matchId: string;
  matchLabel: string;
  reason: NonNullable<SendCoachMatchRegistrationNotificationResult["reason"]>;
  registered: boolean;
}) {
  await getDataService()
    .recordAuditEvent({
      actor,
      action: "notification.created",
      entityType: "notification",
      entityId: matchId || "match-registration",
      summary:
        reason === "already-registered"
          ? `Cron DT no envio recordatorio porque el partido ${matchLabel} ya tiene jugadores cargados.`
          : reason === "no-played-match"
            ? "Cron DT no encontro ultimo partido jugado para pedir carga de jugadores."
            : `Cron DT no pudo verificar si el partido ${matchLabel} tiene jugadores cargados.`,
      metadata: {
        matchId,
        matchLabel,
        reason,
        registered,
      },
    })
    .catch((error) => logServerError("notification.audit_failed", error));
}

export function buildEmptyResult({
  matchId,
  matchLabel,
  reason,
  registered,
}: {
  matchId: string;
  matchLabel: string;
  reason: NonNullable<SendCoachMatchRegistrationNotificationResult["reason"]>;
  registered: boolean;
}): SendCoachMatchRegistrationNotificationResult {
  return {
    coaches: 0,
    failed: 0,
    matchId,
    matchLabel,
    notificationRecordsFailed: 0,
    reason,
    registered,
    sent: 0,
    skipped: 0,
    skippedAlreadyNotified: 0,
    skippedNoSubscriptions: 0,
  };
}
