import "server-only";
import type { LeagueFixtureData, FixtureMatchScheduleOverride } from "@/types/fixture";
import { createMatchOverrideMapper } from "@/lib/league/apply-match-override";
import {
  dedupeLeagueMatches,
  buildNextMatches,
  buildLastMatches,
} from "@/lib/league/match-lists";
import { buildScorerRows } from "@/lib/league/scorers";
/** Aplica los ajustes locales a una copia y respeta los resultados oficiales. */
export function applyLeagueFixtureScheduleOverrides(
  data: LeagueFixtureData,
  overrides: FixtureMatchScheduleOverride[],
): LeagueFixtureData {
  if (overrides.length === 0) {
    return data;
  }

  const applyOverride = createMatchOverrideMapper(overrides);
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
