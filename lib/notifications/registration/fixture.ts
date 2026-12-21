import "server-only";
import { type IDataService } from "@/services/IDataService";
import { type LeagueFixtureMatch, type LeagueFixtureData } from "@/types/fixture";
import {
  buildMatchRegistrationStatusByMatchKey,
  getMatchRegistrationStatusKeyForFixture,
} from "@/lib/match-registration-form";

export async function getFixtureMatchRegistrationStatus(
  dataService: IDataService,
  match: LeagueFixtureMatch,
) {
  const playerOfMatchData = await dataService.getPlayerOfMatchData(
    "match-registration-cron",
  );

  if (playerOfMatchData.source.status === "error") {
    return "error" as const;
  }

  const statusByMatchKey = buildMatchRegistrationStatusByMatchKey(
    playerOfMatchData.matches,
  );
  const status = statusByMatchKey[getMatchRegistrationStatusKeyForFixture(match)];

  return status?.registered ? ("registered" as const) : ("missing" as const);
}

export function findLatestPlayedClubMatch(fixture: LeagueFixtureData) {
  return dedupeMatches([
    ...fixture.allClubMatches,
    ...fixture.clubMatches,
    ...fixture.lastMatches,
    ...fixture.matches,
    ...fixture.allCompetitionMatches,
  ])
    .filter(
      (match) => match.isClubMatch && match.status === "played" && !match.involvesBye,
    )
    .sort((left, right) => getMatchSortValue(right) - getMatchSortValue(left))[0];
}

function dedupeMatches(matches: LeagueFixtureMatch[]) {
  const seen = new Set<string>();
  const unique: LeagueFixtureMatch[] = [];

  for (const match of matches) {
    if (seen.has(match.id)) {
      continue;
    }

    seen.add(match.id);
    unique.push(match);
  }

  return unique;
}

function getMatchSortValue(match: LeagueFixtureMatch) {
  const time = /^(\d{1,2}):(\d{2})/.exec(match.time);
  const hour = time ? Number(time[1]) : 23;
  const minute = time ? Number(time[2]) : 59;
  const value = new Date(
    `${match.dateIso ?? ""}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00-03:00`,
  ).getTime();

  return Number.isNaN(value) ? Number.MIN_SAFE_INTEGER : value;
}
