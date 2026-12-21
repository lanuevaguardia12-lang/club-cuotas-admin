import "server-only";
import type { MatchRecord } from "@/types/match-attendance";
import type { LeagueFixtureMatch, LeagueCompetitionKind } from "@/types/fixture";
import { getPeriodFromDate } from "@/services/database/records/shared/dates";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import { getCompetitionStageLabel } from "@/lib/league-competition-label";
import { getPlayerOfMatchSourceLabel } from "@/services/database/player-of-match/match-identity";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { cleanFriendlyRival } from "@/services/database/records/matches/overrides";
import { APP_TEAM_NAME } from "@/lib/fixture/team";

export function mergePlayerOfMatchMatches(
  sheetMatches: MatchRecord[],
  fixtureMatches: LeagueFixtureMatch[],
) {
  const matchedSheetIds = new Set<string>();
  const officialMatches = fixtureMatches
    .filter((match) => match.dateIso && match.isClubMatch && !match.involvesBye)
    .map((fixtureMatch) => {
      const sheetMatch = findSheetMatchForFixture(
        sheetMatches,
        fixtureMatch,
        matchedSheetIds,
      );

      if (sheetMatch) {
        matchedSheetIds.add(sheetMatch.id);
      }

      const rival = getFixtureRival(fixtureMatch);
      const date = fixtureMatch.dateIso ?? sheetMatch?.date ?? "";
      const stableMatchId = createFixturePlayerOfMatchId(fixtureMatch);
      const legacyIds = Array.from(
        new Set([sheetMatch?.id].filter((id): id is string => Boolean(id))),
      );

      return {
        id: stableMatchId,
        legacyIds: legacyIds.filter((legacyId) => legacyId !== stableMatchId),
        date,
        period: getPeriodFromDate(date) ?? getCurrentPeriod(),
        rival,
        sourceType: fixtureMatch.competitionKind,
        sourceLabel:
          getCompetitionStageLabel(
            fixtureMatch.competitionName,
            fixtureMatch.categoryName,
          ) ?? getPlayerOfMatchSourceLabel(fixtureMatch.competitionKind),
        resultLabel: getFixtureResultLabel(fixtureMatch),
        canEdit: false,
        localTeam: fixtureMatch.localTeam,
        visitorTeam: fixtureMatch.visitorTeam,
        players: sheetMatch?.players ?? [],
        venue: sheetMatch?.venue ?? "",
        coachAttended: sheetMatch?.coachAttended ?? false,
        loadedAt: sheetMatch?.loadedAt ?? date,
      } satisfies MatchRecord;
    });
  const formOnlyMatches = sheetMatches
    .filter((match) => !matchedSheetIds.has(match.id))
    .map((match) => enrichFormOnlyPlayerOfMatch(match));

  return [...officialMatches, ...formOnlyMatches].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
}

function findSheetMatchForFixture(
  sheetMatches: MatchRecord[],
  fixtureMatch: LeagueFixtureMatch,
  matchedSheetIds: Set<string>,
) {
  const date = fixtureMatch.dateIso;

  if (!date) {
    return undefined;
  }

  const fixtureRivalKey = normalizeClubPlayerName(getFixtureRival(fixtureMatch));
  const candidates = sheetMatches.filter(
    (match) =>
      match.date === date &&
      !matchedSheetIds.has(match.id) &&
      !isFriendlyMatchRecord(match) &&
      isCompatiblePlayerOfMatchCompetition(match, fixtureMatch.competitionKind),
  );
  const exactMatch = candidates.find((match) =>
    areComparableRivals(normalizeClubPlayerName(match.rival), fixtureRivalKey),
  );

  return exactMatch ?? (candidates.length === 1 ? candidates[0] : undefined);
}

function enrichFormOnlyPlayerOfMatch(match: MatchRecord): MatchRecord {
  const sourceType: LeagueCompetitionKind =
    match.sourceType ?? (isFriendlyMatchRecord(match) ? "friendly" : "league");
  const rival = sourceType === "friendly" ? cleanFriendlyRival(match.rival) : match.rival;

  return {
    ...match,
    rival,
    sourceType,
    sourceLabel: getPlayerOfMatchSourceLabel(sourceType),
    resultLabel:
      match.resultLabel ??
      (sourceType === "friendly" ? "Sin resultado oficial" : "Pendiente"),
    canEdit: sourceType === "friendly",
  };
}

function isFriendlyMatchRecord(match: MatchRecord) {
  return (
    match.sourceType === "friendly" ||
    /^amistoso\b/i.test(removeFriendlyAccents(match.rival))
  );
}

function isCompatiblePlayerOfMatchCompetition(
  match: MatchRecord,
  fixtureCompetitionKind: LeagueCompetitionKind,
) {
  return !match.sourceType || match.sourceType === fixtureCompetitionKind;
}

function removeFriendlyAccents(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function areComparableRivals(left: string, right: string) {
  return (
    left === right ||
    (left.length >= 4 && right.includes(left)) ||
    (right.length >= 4 && left.includes(right))
  );
}

function getFixtureRival(match: LeagueFixtureMatch) {
  return match.localTeam === APP_TEAM_NAME ? match.visitorTeam : match.localTeam;
}

function getFixtureResultLabel(match: LeagueFixtureMatch) {
  if (
    match.status === "played" &&
    typeof match.localScore === "number" &&
    typeof match.visitorScore === "number"
  ) {
    return `${match.localTeam} ${match.localScore}-${match.visitorScore} ${match.visitorTeam}`;
  }

  if (match.status === "without-result") {
    return "Sin resultado publicado";
  }

  return "Pendiente";
}

function createFixturePlayerOfMatchId(match: LeagueFixtureMatch) {
  return `fixture-${match.id}`;
}
