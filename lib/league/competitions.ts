import "server-only";
import { type LeagueTournamentOption, type LeagueCompetitionKind } from "@/types/fixture";
import { type LeagueCompetitionTarget } from "@/lib/league/types";
import { removeAccents } from "@/lib/league/html";

export function getClubCompetitionTargets(
  tournaments: LeagueTournamentOption[],
  year: number,
) {
  return filterTournamentsByYear(tournaments, year)
    .flatMap((tournament) =>
      tournament.categories.map((category): LeagueCompetitionTarget => ({
        tournament,
        category,
      })),
    )
    .sort(sortCompetitionTargets);
}

export function filterTournamentsByYear(
  tournaments: LeagueTournamentOption[],
  year: number,
) {
  return tournaments.filter((tournament) => getTournamentYear(tournament.name) === year);
}

export function getAvailableYears(tournaments: LeagueTournamentOption[]) {
  return Array.from(
    new Set(
      tournaments
        .map((tournament) => getTournamentYear(tournament.name))
        .filter((year): year is number => Boolean(year)),
    ),
  ).sort((left, right) => right - left);
}

export function getTournamentYear(name: string) {
  const year = Number(/\b(20\d{2})\b/.exec(name)?.[1]);

  return Number.isFinite(year) && year > 0 ? year : undefined;
}

export function getLeagueCompetitionKind(
  tournamentName: string,
  categoryName = "",
): LeagueCompetitionKind {
  const normalized = removeAccents(`${tournamentName} ${categoryName}`).toLowerCase();

  if (/\bamistoso\b/.test(normalized)) {
    return "friendly";
  }

  if (/\bcopa\b|play\s*off|semifinal|final|promocion/.test(normalized)) {
    return "cup";
  }

  return "league";
}

function sortCompetitionTargets(
  left: LeagueCompetitionTarget,
  right: LeagueCompetitionTarget,
) {
  const priorityDiff =
    getCompetitionPriority(right) - getCompetitionPriority(left) ||
    getTournamentIdNumber(right.tournament.id) -
      getTournamentIdNumber(left.tournament.id);

  if (priorityDiff !== 0) {
    return priorityDiff;
  }

  return left.category.name.localeCompare(right.category.name, "es-AR");
}

export function getCompetitionPriority(target: LeagueCompetitionTarget) {
  const normalized = removeAccents(
    `${target.tournament.name} ${target.category.name}`,
  ).toLowerCase();

  if (/\bcopa\b/.test(normalized)) {
    return 3;
  }

  if (/clausura/.test(normalized)) {
    return 2;
  }

  if (/apertura/.test(normalized)) {
    return 1;
  }

  return 0;
}

export function getTournamentIdNumber(value: string) {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

export function sortTournaments(a: LeagueTournamentOption, b: LeagueTournamentOption) {
  const aYear = Number(/\b(20\d{2})\b/.exec(a.name)?.[1] ?? 0);
  const bYear = Number(/\b(20\d{2})\b/.exec(b.name)?.[1] ?? 0);

  if (aYear !== bYear) {
    return bYear - aYear;
  }

  return a.name.localeCompare(b.name, "es-AR");
}
