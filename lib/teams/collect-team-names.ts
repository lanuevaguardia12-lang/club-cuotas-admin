import { normalizeTeamProfileKey } from "@/lib/team-profiles";
import type { LeagueFixtureData } from "@/types/fixture";

/** Deduplicate official names across matches and standings, preserving the first spelling. */
export function collectTeamNames(fixture: LeagueFixtureData, clubName: string) {
  const namesByKey = new Map<string, string>();
  const matches =
    fixture.allCompetitionMatches.length > 0
      ? fixture.allCompetitionMatches
      : fixture.matches;

  addTeamName(namesByKey, clubName);

  for (const match of matches) {
    addTeamName(namesByKey, match.localTeam);
    addTeamName(namesByKey, match.visitorTeam);
  }

  for (const row of fixture.standings) {
    addTeamName(namesByKey, row.teamName);
  }

  return [...namesByKey.values()].sort((left, right) => left.localeCompare(right, "es"));
}

function addTeamName(namesByKey: Map<string, string>, name: string) {
  const key = normalizeTeamProfileKey(name);

  if (key && !namesByKey.has(key)) {
    namesByKey.set(key, name);
  }
}
