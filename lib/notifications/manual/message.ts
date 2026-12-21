import { type ManualRunKind } from "@/lib/notifications/manual/types";

export function buildSuccessMessage(
  kind: ManualRunKind,
  result: Record<string, unknown> | null,
) {
  if (kind === "annual-mvp") {
    return (
      [
        `${numberValue(result?.created)} avisos en la campana`,
        `${numberValue(result?.pushSent)} push entregados`,
        `${numberValue(result?.noDevice)} sin dispositivo`,
        `${numberValue(result?.pushFailed)} push fallidos`,
        `${numberValue(result?.alreadyCreated)} ya registrados`,
      ].join(" · ") +
      (result?.deliveryTrackingFailed
        ? ". No se pudo guardar el estado de entrega."
        : ".")
    );
  }
  if (kind === "upcoming-match") {
    return `Próximo partido: ${numberValue(result?.sent)} enviadas, ${numberValue(
      result?.skippedNoSubscriptions,
    )} sin dispositivo, ${numberValue(result?.failed)} fallidas.`;
  }

  if (kind === "fee-defined") {
    return `Cuota definida: ${numberValue(
      result?.notificationsCreated,
    )} registros, ${numberValue(result?.pushSent)} push enviados, ${numberValue(
      result?.skippedNoPush,
    )} sin dispositivo.`;
  }

  if (kind === "fee-reminder") {
    return `Cuota vencida: ${numberValue(result?.totalPending)} pendientes, ${numberValue(
      result?.sent,
    )} enviadas, ${numberValue(result?.skippedNoPush)} sin dispositivo, ${numberValue(
      result?.failed,
    )} fallidas.`;
  }

  if (kind === "mvp") {
    return `MVP: ${numberValue(result?.sent)} enviadas, ${numberValue(
      result?.skippedNoSubscriptions,
    )} sin dispositivo, ${numberValue(result?.failed)} fallidas.`;
  }

  if (kind === "match-registration") {
    const sent = numberValue(result?.sent);
    const failed = numberValue(result?.failed);
    const skipped = numberValue(result?.skipped);
    const skippedNoSubscriptions = numberValue(result?.skippedNoSubscriptions);
    const skippedAlreadyNotified = numberValue(result?.skippedAlreadyNotified);
    const otherSkipped = Math.max(
      0,
      skipped - skippedNoSubscriptions - skippedAlreadyNotified,
    );
    const matchLabel =
      typeof result?.matchLabel === "string" && result.matchLabel
        ? ` Partido: ${result.matchLabel}.`
        : "";
    const reason =
      typeof result?.reason === "string"
        ? ` Motivo: ${getMatchRegistrationReasonLabel(result.reason)}.`
        : "";
    const details = [
      `${sent} enviadas`,
      `${skippedNoSubscriptions} sin dispositivo`,
      skippedAlreadyNotified > 0 ? `${skippedAlreadyNotified} ya avisadas` : "",
      otherSkipped > 0 ? `${otherSkipped} omitidas` : "",
      `${failed} fallidas`,
    ].filter(Boolean);

    return `DT: ${details.join(", ")}.${reason}${matchLabel}`;
  }

  return `Cumpleaños: ${numberValue(result?.birthdays)} cumpleaños, ${numberValue(
    result?.sent,
  )} enviadas, ${numberValue(result?.skipped)} omitidas, ${numberValue(
    result?.failed,
  )} fallidas.`;
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function getMatchRegistrationReasonLabel(reason: string) {
  if (reason === "already-registered") {
    return "el último partido ya tiene jugadores cargados";
  }

  if (reason === "no-played-match") {
    return "no se encontró un último partido jugado";
  }

  if (reason === "registration-status-error") {
    return "no se pudo verificar si el partido tiene jugadores cargados";
  }

  return reason;
}
