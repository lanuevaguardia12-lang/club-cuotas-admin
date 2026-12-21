import { formatPeriod } from "@/lib/notifications/format-period";
import { type AppNotification } from "@/types/premium";

export function parseNotificationReference(notification: AppNotification) {
  const referenceId = notification.referenceId ?? "";
  const parts = referenceId.split(":");

  if (parts[0] === "upcoming-match" || parts[0] === "upcoming-match-coach") {
    return {
      detail: `${parts[2] || "Fecha"} · ${(parts[3] || "").toUpperCase()} · vs ${humanizeReferenceSegment(parts[4])}`,
      playerId: undefined,
      userId: parts[1],
    };
  }

  if (parts[0] === "fee-defined" || parts[0] === "fee-reminder") {
    return {
      detail: `Mes ${formatPeriod(notification.period ?? parts[2] ?? "")}`,
      playerId: parts[1],
      userId: undefined,
    };
  }

  if (parts[0] === "mvp") {
    const isLegacy = parts.length === 3;
    const userId = isLegacy ? parts[1] : parts[2];
    const matchId = isLegacy ? parts[2] : parts[3];

    return {
      detail: matchId ? `Partido ${matchId}` : "Partido MVP",
      playerId: undefined,
      userId,
    };
  }

  if (parts[0] === "annual-mvp") {
    return { detail: `MVP del año ${parts[1]}`, playerId: undefined, userId: parts[2] };
  }

  if (parts[0] === "match-registration") {
    return {
      detail: parts[2] ? `Partido ${parts[2]}` : "Carga de jugadores",
      playerId: undefined,
      userId: parts[1],
    };
  }

  if (parts[0] === "birthday") {
    return {
      detail: `${parts[1] || "Fecha"} · ${
        parts[4] === "self" ? "Cumpleaños propio" : "Cumpleaños del club"
      }`,
      playerId: parts[2],
      userId: parts[3],
    };
  }

  return {
    detail: notification.message,
    playerId: undefined,
    userId: undefined,
  };
}

export function buildNotificationDetail(
  notification: AppNotification,
  parsed: ReturnType<typeof parseNotificationReference>,
) {
  if (notification.matchLabel) {
    return notification.matchLabel;
  }

  if (notification.period) {
    return `Mes ${formatPeriod(notification.period)}`;
  }

  return parsed.detail || notification.message;
}

function humanizeReferenceSegment(value: string | undefined) {
  if (!value) {
    return "-";
  }

  return value
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
