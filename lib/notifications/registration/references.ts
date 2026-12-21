import "server-only";
import { type LeagueFixtureMatch } from "@/types/fixture";
import { getRivalName } from "@/lib/notifications/fixture";
import { type AppNotification } from "@/types/premium";
import { getArgentinaDateIso } from "@/lib/notifications/date";

export function formatMatchLabel(match: LeagueFixtureMatch) {
  const date = match.dateIso || match.roundDate || "Fecha sin publicar";
  const rival = getRivalName(match);
  const score =
    typeof match.localScore === "number" && typeof match.visitorScore === "number"
      ? ` · ${match.localTeam} ${match.localScore}-${match.visitorScore} ${match.visitorTeam}`
      : "";

  return `${date} · ${match.competitionKind.toUpperCase()} · vs ${rival}${score}`;
}

export function getCoachMatchRegistrationReferenceId(
  userId: string,
  match: LeagueFixtureMatch,
  notificationDate?: string,
) {
  return ["match-registration", userId, match.id, notificationDate]
    .filter(Boolean)
    .join(":");
}

export function hasAlreadyNotifiedCoachForMatchOnDate({
  match,
  notificationDate,
  notifications,
  referenceId,
  userId,
}: {
  match: LeagueFixtureMatch;
  notificationDate?: string;
  notifications: AppNotification[];
  referenceId: string;
  userId: string;
}) {
  if (!notificationDate) {
    return notifications.some((notification) => notification.referenceId === referenceId);
  }

  const immediateReferenceId = getCoachMatchRegistrationReferenceId(userId, match);

  return notifications.some((notification) => {
    if (notification.referenceId === referenceId) {
      return true;
    }

    return (
      notification.referenceId === immediateReferenceId &&
      getArgentinaDateIso(new Date(notification.createdAt)) === notificationDate
    );
  });
}
