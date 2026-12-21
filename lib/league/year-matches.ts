import "server-only";
import { DEFAULT_YEAR } from "@/lib/league/config";
import { type LeagueTournamentOption } from "@/types/fixture";
import {
  type LeagueSnapshot,
  type GetLeagueClubMatchesOptions,
} from "@/lib/league/types";
import { readLeagueSnapshot } from "@/lib/league/snapshot-cache";
import { getClubCompetitionTargets } from "@/lib/league/competitions";
import { sortMatchesBySchedule, updateMatchDateStatus } from "@/lib/league/schedule";
import { dedupeLeagueMatches } from "@/lib/league/match-lists";

export async function getLeagueClubMatchesForYear(
  year = DEFAULT_YEAR,
  tournaments?: LeagueTournamentOption[],
  options: GetLeagueClubMatchesOptions = {},
) {
  const snapshot = await readLeagueSnapshot();
  const matches = getLeagueCompetitionMatchesForYear(
    snapshot,
    year,
    tournaments,
    options,
  );

  return matches.filter((match) => match.isClubMatch && !match.involvesBye);
}

/** Usa la misma revisión de la liga para el resumen y todos los partidos del año. */
export function getLeagueCompetitionMatchesForYear(
  snapshot: LeagueSnapshot,
  year: number,
  tournaments?: LeagueTournamentOption[],
  options: GetLeagueClubMatchesOptions = {},
) {
  const targets = getClubCompetitionTargets(tournaments ?? snapshot.tournaments, year);
  const selectedTargets =
    typeof options.targetLimit === "number"
      ? targets.slice(0, options.targetLimit)
      : targets;
  const targetKeys = new Set(
    selectedTargets.map((target) => `${target.tournament.id}:${target.category.id}`),
  );

  return sortMatchesBySchedule(
    dedupeLeagueMatches(
      snapshot.competitions
        .filter((item) => targetKeys.has(`${item.tournament.id}:${item.category.id}`))
        .flatMap((item) => item.rounds.flatMap((round) => round.matches))
        .filter((match) => !match.involvesBye)
        .map(updateMatchDateStatus),
    ),
  );
}
