import "server-only";
import { type LeagueFixtureMatch } from "@/types/fixture";
import { sortMatchesBySchedule, getMatchSortValue } from "@/lib/league/schedule";
import { normalizeTextKey } from "@/lib/league/html";

export function buildNextMatches(matches: LeagueFixtureMatch[]) {
  return sortMatchesBySchedule(
    matches.filter((match) => match.status === "pending" && !match.involvesBye),
  ).slice(0, 3);
}

export function buildLastMatches(matches: LeagueFixtureMatch[]) {
  const knownDate = (match: LeagueFixtureMatch) => {
    const value = getMatchSortValue(match);
    return value === Number.MAX_SAFE_INTEGER ? 0 : value;
  };
  return matches
    .filter((match) => match.status === "played" && !match.involvesBye)
    .sort((left, right) => knownDate(right) - knownDate(left))
    .slice(0, 3);
}

export function dedupeLeagueMatches(matches: LeagueFixtureMatch[]) {
  const seen = new Set<string>();
  const uniqueMatches: LeagueFixtureMatch[] = [];

  for (const match of matches) {
    const key = [
      match.competitionKind,
      normalizeTextKey(match.competitionName),
      match.dateIso ?? match.roundDate,
      normalizeTextKey(match.localTeam),
      normalizeTextKey(match.visitorTeam),
    ].join("|");

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    uniqueMatches.push(match);
  }

  return uniqueMatches;
}
