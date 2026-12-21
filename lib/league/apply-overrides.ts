import "server-only";
import {
  type LeagueFixtureData,
  type FixtureMatchScheduleOverride,
  type LeagueFixtureMatch,
  type LeagueGoalEvent,
} from "@/types/fixture";
import {
  splitFixtureOverrideDateTime,
  formatFixtureRoundDate,
  getScheduleAdjustedStatus,
} from "@/lib/league/schedule";
import {
  dedupeLeagueMatches,
  buildNextMatches,
  buildLastMatches,
} from "@/lib/league/match-lists";
import { buildScorerRows } from "@/lib/league/scorers";
import { stripGoalCountMarker, parseGoalCountMarker } from "@/lib/fixture-goals";
import { APP_TEAM_NAME } from "@/lib/league/config";

/** Aplica los ajustes locales a una copia y respeta los resultados oficiales. */
export function applyLeagueFixtureScheduleOverrides(
  data: LeagueFixtureData,
  overrides: FixtureMatchScheduleOverride[],
): LeagueFixtureData {
  if (overrides.length === 0) {
    return data;
  }

  const overridesByMatchId = new Map(
    overrides.map((override) => [override.matchId, override]),
  );
  const applyOverride = (match: LeagueFixtureMatch): LeagueFixtureMatch => {
    const override = overridesByMatchId.get(match.id);

    if (!override) {
      return match;
    }

    const { dateIso, time } = splitFixtureOverrideDateTime(override.dateTime);
    const nextDateIso = dateIso ?? match.dateIso;
    const hasOfficialScore =
      typeof match.localScore === "number" && typeof match.visitorScore === "number";
    const hasManualScore =
      typeof override.localScore === "number" &&
      typeof override.visitorScore === "number";
    const hasManualPenalties =
      typeof override.localPenaltyScore === "number" &&
      typeof override.visitorPenaltyScore === "number";
    const manualGoalEvents = buildManualGoalEvents(override.goalScorers);

    return {
      ...match,
      convokedPlayerNames: override.convokedPlayerNames,
      dateIso: nextDateIso,
      goalEvents: [...match.goalEvents, ...manualGoalEvents],
      goals: [...match.goals, ...formatManualGoalLabels(override.goalScorers)],
      localScore:
        !hasOfficialScore && hasManualScore ? override.localScore : match.localScore,
      localPenaltyScore: hasManualPenalties
        ? override.localPenaltyScore
        : match.localPenaltyScore,
      manualGoalScorers: override.goalScorers,
      resultOverrideUpdatedAt:
        hasManualScore || hasManualPenalties || override.goalScorers.length > 0
          ? override.updatedAt
          : undefined,
      roundDate: dateIso ? formatFixtureRoundDate(dateIso) : match.roundDate,
      scheduleOverrideUpdatedAt: override.updatedAt,
      status:
        !hasOfficialScore && hasManualScore
          ? "played"
          : getScheduleAdjustedStatus(match, nextDateIso),
      time: time ?? match.time,
      visitorScore:
        !hasOfficialScore && hasManualScore ? override.visitorScore : match.visitorScore,
      visitorPenaltyScore: hasManualPenalties
        ? override.visitorPenaltyScore
        : match.visitorPenaltyScore,
    };
  };
  const rounds = data.rounds.map((round) => ({
    ...round,
    matches: round.matches.map(applyOverride),
  }));
  const matches = rounds.flatMap((round) => round.matches);
  const clubMatches = matches.filter((match) => match.isClubMatch);
  const allClubMatches = dedupeLeagueMatches(
    (data.allClubMatches.length > 0 ? data.allClubMatches : data.clubMatches)
      .map(applyOverride)
      .filter((match) => match.isClubMatch && !match.involvesBye),
  );
  const allCompetitionMatches = dedupeLeagueMatches(
    (data.allCompetitionMatches.length > 0 ? data.allCompetitionMatches : data.matches)
      .map(applyOverride)
      .filter((match) => !match.involvesBye),
  );

  return {
    ...data,
    allCompetitionMatches,
    allClubMatches,
    clubMatches,
    matches,
    nextMatches: buildNextMatches(allClubMatches),
    lastMatches: buildLastMatches(allClubMatches),
    rounds,
    scorers: buildScorerRows(matches),
  };
}

function buildManualGoalEvents(goalScorers: string[]): LeagueGoalEvent[] {
  return goalScorers.flatMap((playerName) => {
    const cleanPlayerName = stripGoalCountMarker(playerName);
    const count = parseGoalCountMarker(playerName);

    if (!cleanPlayerName) {
      return [];
    }

    return Array.from({ length: count }, () => ({
      playerName: cleanPlayerName,
      teamName: APP_TEAM_NAME,
    }));
  });
}

function formatManualGoalLabels(goalScorers: string[]) {
  return goalScorers.map((playerName) => `${APP_TEAM_NAME}: ${playerName}`);
}
