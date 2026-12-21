import "server-only";
import { type LeagueFixtureMatch } from "@/types/fixture";
import { getRivalName } from "@/lib/notifications/fixture";
import { type AppNotification } from "@/types/premium";

export function getUpcomingMatchReferenceId(
  userId: string,
  match: LeagueFixtureMatch,
  coach: boolean,
) {
  const dateKey = match.dateIso || match.roundDate || "sin-fecha";
  const rivalKey = normalizeReferenceSegment(getRivalName(match));
  const competitionKey = normalizeReferenceSegment(match.competitionKind);

  return `${coach ? "upcoming-match-coach" : "upcoming-match"}:${userId}:${dateKey}:${competitionKey}:${rivalKey}`;
}

export function getLegacyUpcomingMatchReferenceId(
  userId: string,
  match: LeagueFixtureMatch,
) {
  return `upcoming-match:${userId}:${match.id}`;
}

export function isDeliveredNotificationRecord(notification: AppNotification) {
  return (
    notification.deliveryStatus === "created" || notification.deliveryStatus === "sent"
  );
}

export function formatUpcomingMatchLabel(match: LeagueFixtureMatch) {
  const date = match.dateIso || match.roundDate || "Fecha a definir";
  const competition = match.competitionKind.toUpperCase();

  return `${date} · ${competition} · vs ${getRivalName(match)}`;
}

function normalizeReferenceSegment(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function addDaysToDateIso(dateIso: string, days: number) {
  const [year, month, day] = dateIso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days, 12));

  return date.toISOString().slice(0, 10);
}
