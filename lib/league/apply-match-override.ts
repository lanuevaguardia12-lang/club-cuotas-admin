import "server-only";
import type {
  FixtureMatchScheduleOverride,
  LeagueFixtureMatch,
  LeagueGoalEvent,
} from "@/types/fixture";
import {
  splitFixtureOverrideDateTime,
  formatFixtureRoundDate,
  getScheduleAdjustedStatus,
} from "@/lib/league/schedule";
import { stripGoalCountMarker, parseGoalCountMarker } from "@/lib/fixture-goals";
import { APP_TEAM_NAME } from "@/lib/fixture/team";

/** Conserva el marcador oficial. Cada origen interpreta la fecha antes de aplicar el ajuste. */
export function createMatchOverrideMapper(
  overrides: FixtureMatchScheduleOverride[],
  readDateTime: (value: string) => {
    dateIso?: string;
    time?: string;
  } = splitFixtureOverrideDateTime,
) {
  const overridesByMatchId = new Map(
    overrides.map((override) => [override.matchId, override]),
  );
  return (match: LeagueFixtureMatch): LeagueFixtureMatch => {
    const override = overridesByMatchId.get(match.id);

    if (!override) {
      return match;
    }

    const { dateIso, time } = readDateTime(override.dateTime);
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
