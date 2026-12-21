import { type LeagueFixtureMatch } from "@/types/fixture";
import { APP_TEAM_NAME } from "@/lib/fixture/team";

export type OutcomeKind = "draw" | "loss" | "none" | "win";

export interface MatchOutcome {
  kind: OutcomeKind;
  label: string;
  rival?: string;
}

export function getLastPlayedMatchesForTeam(
  matches: LeagueFixtureMatch[],
  teamName: string,
  beforeMatch: LeagueFixtureMatch,
) {
  const beforeValue = getFixtureMatchSortValue(beforeMatch);

  return [...matches]
    .filter(
      (match) =>
        match.status === "played" &&
        isTeamInMatch(match, teamName) &&
        getFixtureMatchSortValue(match) < beforeValue,
    )
    .sort(
      (left, right) => getFixtureMatchSortValue(right) - getFixtureMatchSortValue(left),
    );
}

export function getVersusClubResult(
  matches: LeagueFixtureMatch[],
  teamName: string,
): MatchOutcome {
  const match = matches.find(
    (candidate) =>
      candidate.status === "played" &&
      candidate.isClubMatch &&
      isTeamInMatch(candidate, teamName),
  );

  if (!match) {
    return { kind: "none" as const, label: "S/R" };
  }

  const outcome = getTeamMatchOutcome(match, APP_TEAM_NAME);

  return {
    kind: outcome.kind,
    label: outcome.label,
  };
}

/** Calcula el resultado desde el lado del equipo consultado e incluye la definición por penales. */
export function getTeamMatchOutcome(
  match: LeagueFixtureMatch,
  teamName: string,
): MatchOutcome {
  const isLocal = areSameFixtureTeam(match.localTeam, teamName);
  const teamScore = isLocal ? match.localScore : match.visitorScore;
  const rivalScore = isLocal ? match.visitorScore : match.localScore;
  const teamPenaltyScore = isLocal ? match.localPenaltyScore : match.visitorPenaltyScore;
  const rivalPenaltyScore = isLocal ? match.visitorPenaltyScore : match.localPenaltyScore;
  const rival = isLocal ? match.visitorTeam : match.localTeam;

  if (
    match.status !== "played" ||
    typeof teamScore !== "number" ||
    typeof rivalScore !== "number"
  ) {
    return {
      kind: "none" as const,
      label: "S/R",
      rival,
    };
  }

  const hasPenalties =
    typeof teamPenaltyScore === "number" && typeof rivalPenaltyScore === "number";
  const kind =
    teamScore > rivalScore
      ? "win"
      : teamScore < rivalScore
        ? "loss"
        : hasPenalties && teamPenaltyScore !== rivalPenaltyScore
          ? teamPenaltyScore > rivalPenaltyScore
            ? "win"
            : "loss"
          : "draw";
  const label = hasPenalties
    ? `${teamScore}-${rivalScore} (${teamPenaltyScore}-${rivalPenaltyScore} pen)`
    : `${teamScore}-${rivalScore}`;

  return {
    kind,
    label,
    rival,
  };
}

function isTeamInMatch(match: LeagueFixtureMatch, teamName: string) {
  return (
    areSameFixtureTeam(match.localTeam, teamName) ||
    areSameFixtureTeam(match.visitorTeam, teamName)
  );
}

export function areSameFixtureTeam(left: string, right: string) {
  return normalizeFixtureTeamKey(left) === normalizeFixtureTeamKey(right);
}

function normalizeFixtureTeamKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(club|asociacion deportiva|asoc deportiva)\s+/, "");
}

function getFixtureMatchSortValue(match: LeagueFixtureMatch) {
  const time = /^(\d{1,2}):(\d{2})/.exec(match.time);
  const hour = time ? Number(time[1]) : 23;
  const minute = time ? Number(time[2]) : 59;
  const value = new Date(
    `${match.dateIso ?? ""}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00-03:00`,
  ).getTime();

  return Number.isNaN(value) ? Number.MAX_SAFE_INTEGER : value;
}
