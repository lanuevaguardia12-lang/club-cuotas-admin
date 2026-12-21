import "server-only";
import {
  type LeagueSnapshot,
  type GetLeagueFixtureDataInput,
  type LeagueSnapshotCompetition,
} from "@/lib/league/types";
import {
  getTournamentYear,
  filterTournamentsByYear,
  getAvailableYears,
  getLeagueCompetitionKind,
  getCompetitionPriority,
  getTournamentIdNumber,
} from "@/lib/league/competitions";
import {
  DEFAULT_TOURNAMENT_ID,
  DEFAULT_CATEGORY_ID,
  DEFAULT_YEAR,
} from "@/lib/league/config";
import { FALLBACK_TOURNAMENTS } from "@/lib/league/fallback-tournaments";
import { getMatchSortValue } from "@/lib/league/schedule";
import { type LeagueCompetitionKind, type LeagueTournamentOption } from "@/types/fixture";

export function selectCompetition(
  snapshot: Pick<
    LeagueSnapshot,
    "tournaments" | "competitions" | "unavailableCompetitionKeys"
  >,
  input: GetLeagueFixtureDataInput,
) {
  const { tournaments } = snapshot;
  const parsedCompetition = parseCompetitionKey(input.competition);
  const requestedYear = parseRequestedYear(input.year);
  const requestedTournamentId = parsedCompetition?.tournamentId ?? input.tournamentId;
  const requestedCategoryId = parsedCompetition?.categoryId ?? input.categoryId;
  const requested = findCompetition(
    tournaments,
    requestedTournamentId,
    requestedCategoryId,
  );

  if (
    requested &&
    (!requestedYear || getTournamentYear(requested.tournament.name) === requestedYear)
  ) {
    return requested;
  }

  if (!requestedTournamentId && !requestedCategoryId) {
    const currentClubCompetition = findCompetition(
      tournaments,
      DEFAULT_TOURNAMENT_ID,
      DEFAULT_CATEGORY_ID,
    );
    if (
      currentClubCompetition &&
      (!requestedYear || requestedYear === DEFAULT_YEAR) &&
      snapshot.unavailableCompetitionKeys?.includes(
        `${DEFAULT_TOURNAMENT_ID}:${DEFAULT_CATEGORY_ID}`,
      )
    ) {
      return currentClubCompetition;
    }
    const latestClubCompetition = findLatestClubCompetition(snapshot, requestedYear);

    if (latestClubCompetition) {
      return latestClubCompetition;
    }
  }

  const yearTournaments = filterTournamentsByYear(
    tournaments,
    requestedYear ?? DEFAULT_YEAR,
  );
  const fallbackYearTournaments =
    yearTournaments.length > 0 ? yearTournaments : tournaments;

  return (
    findByTournamentAndCategoryName(
      fallbackYearTournaments,
      "Clausura 2026",
      'Primera "B"',
    ) ??
    findCompetition(
      fallbackYearTournaments,
      DEFAULT_TOURNAMENT_ID,
      DEFAULT_CATEGORY_ID,
    ) ??
    findByTournamentAndCategoryName(
      fallbackYearTournaments,
      "Apertura 2026",
      'Primera "B"',
    ) ??
    firstAvailableCompetition(fallbackYearTournaments) ??
    firstAvailableCompetition(FALLBACK_TOURNAMENTS)!
  );
}

function findLatestClubCompetition(
  snapshot: Pick<LeagueSnapshot, "tournaments" | "competitions">,
  requestedYear?: number,
) {
  const years = requestedYear ? [requestedYear] : getAvailableYears(snapshot.tournaments);

  for (const year of years) {
    const target = snapshot.competitions
      .filter(
        (item) =>
          getTournamentYear(item.tournament.name) === year &&
          (item.standings.some((row) => row.isClub) ||
            item.rounds.some((round) =>
              round.matches.some((match) => match.isClubMatch && !match.involvesBye),
            )),
      )
      .sort((left, right) => {
        const kindDiff =
          getDefaultCompetitionKindPriority(
            getLeagueCompetitionKind(right.tournament.name, right.category.name),
          ) -
          getDefaultCompetitionKindPriority(
            getLeagueCompetitionKind(left.tournament.name, left.category.name),
          );
        // A postponed Apertura fixture or an undated match must not replace
        // Clausura's league table. Cup results still enter next/last matches.
        return (
          kindDiff ||
          getCompetitionPriority(right) - getCompetitionPriority(left) ||
          latestKnownClubMatchDate(right) - latestKnownClubMatchDate(left) ||
          getTournamentIdNumber(right.tournament.id) -
            getTournamentIdNumber(left.tournament.id)
        );
      })[0];

    if (target) {
      return target;
    }
  }

  return undefined;
}

function latestKnownClubMatchDate(competition: LeagueSnapshotCompetition) {
  return Math.max(
    0,
    ...competition.rounds
      .flatMap((round) => round.matches)
      .filter((match) => match.isClubMatch && match.dateIso)
      .map(getMatchSortValue)
      .filter((value) => value !== Number.MAX_SAFE_INTEGER),
  );
}

function getDefaultCompetitionKindPriority(kind: LeagueCompetitionKind) {
  return kind === "league" ? 2 : kind === "cup" ? 1 : 0;
}

export function parseRequestedYear(value?: string) {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed >= 2020 && parsed <= 2100
    ? parsed
    : undefined;
}

function parseCompetitionKey(value?: string) {
  const match = /^(\d+):(\d+)$/.exec(value ?? "");

  if (!match) {
    return undefined;
  }

  return {
    tournamentId: match[1],
    categoryId: match[2],
  };
}

function findCompetition(
  tournaments: LeagueTournamentOption[],
  tournamentId?: string,
  categoryId?: string,
) {
  if (!tournamentId || !categoryId) {
    return undefined;
  }

  const tournament = tournaments.find((item) => item.id === tournamentId);
  const category = tournament?.categories.find((item) => item.id === categoryId);

  return tournament && category ? { tournament, category } : undefined;
}

function findByTournamentAndCategoryName(
  tournaments: LeagueTournamentOption[],
  tournamentName: string,
  categoryName: string,
) {
  const tournament = tournaments.find((item) => item.name === tournamentName);
  const category = tournament?.categories.find((item) => item.name === categoryName);

  return tournament && category ? { tournament, category } : undefined;
}

function firstAvailableCompetition(tournaments: LeagueTournamentOption[]) {
  const tournament = tournaments.find((item) => item.categories.length > 0);
  const category = tournament?.categories[0];

  return tournament && category ? { tournament, category } : undefined;
}
