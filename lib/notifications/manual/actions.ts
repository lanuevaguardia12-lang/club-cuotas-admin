import {
  type NotificationAuditType,
  type ManualRunAction,
} from "@/lib/notifications/manual/types";

export function getManualRunActions(
  selectedType: NotificationAuditType,
  period: string,
  year?: number,
): ManualRunAction[] {
  if (selectedType === "annual-mvp" && year !== undefined) {
    return [
      {
        body: { year },
        kind: "annual-mvp",
        label: "Enviar aviso de MVP del año",
        loadingLabel: "Enviando aviso de MVP del año...",
        path: "/api/notifications/annual-mvp",
      },
    ];
  }
  if (selectedType === "upcoming-match") {
    return [
      {
        body: { all: true, ignoreAlreadyNotified: true },
        kind: "upcoming-match",
        label: "Enviar próximo partido",
        loadingLabel: "Enviando notificaciones de próximo partido...",
        path: "/api/cron/upcoming-match-reminders",
      },
    ];
  }

  if (selectedType === "fee") {
    return [
      {
        body: { period },
        kind: "fee-defined",
        label: "Enviar cuota definida",
        loadingLabel: "Enviando notificaciones de cuota definida...",
        path: "/api/cron/player-fee-defined",
      },
      {
        body: { period },
        kind: "fee-reminder",
        label: "Enviar cuota vencida",
        loadingLabel: "Enviando notificaciones de cuota vencida...",
        path: "/api/cron/player-fee-reminders",
      },
    ];
  }

  if (selectedType === "mvp") {
    return [
      {
        body: { all: true, ignoreAlreadyNotified: true },
        kind: "mvp",
        label: "Enviar MVP",
        loadingLabel: "Enviando notificaciones de MVP...",
        path: "/api/cron/player-of-match-reminders",
      },
    ];
  }

  if (selectedType === "match-registration") {
    return [
      {
        body: { ignoreAlreadyNotified: true },
        kind: "match-registration",
        label: "Enviar recordatorio DT",
        loadingLabel: "Enviando recordatorio al DT...",
        path: "/api/cron/match-registration-reminders",
      },
    ];
  }

  if (selectedType === "birthday") {
    return [
      {
        body: { ignoreAlreadyNotified: true },
        kind: "birthday",
        label: "Enviar cumpleaños",
        loadingLabel: "Enviando notificaciones de cumpleaños...",
        path: "/api/cron/birthday-reminders",
      },
    ];
  }

  return [];
}
