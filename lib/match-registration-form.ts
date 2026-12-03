import "server-only";
import { APP_TEAM_NAME, getLeagueFixtureData } from "@/lib/league-fixture";
import type { LeagueFixtureMatch } from "@/types/fixture";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";

export const MATCH_REGISTRATION_DEFAULT_PLAYERS_KEY = "__default";

export interface MatchRegistrationStatus {
  playersCount: number;
  registered: boolean;
}

export async function getAttendanceFixtureRival(fixtureId: string, date?: string) {
  const data = await getLeagueFixtureData({ year: date?.slice(0, 4) });
  const match = data.allClubMatches.find(
    (item) => item.id === fixtureId && item.isClubMatch && !item.involvesBye,
  );
  return match ? getMatchRival(match) : null;
}

interface BuildMatchRegistrationFormUrlInput {
  match: LeagueFixtureMatch;
  playerNames: string[];
}

export function buildMatchRegistrationFormUrl({
  match,
  playerNames,
}: BuildMatchRegistrationFormUrlInput) {
  void playerNames;
  const params = new URLSearchParams({
    date: match.dateIso ?? "",
    rival: getMatchRival(match),
    sourceType: match.competitionKind,
  });
  if (match.id) params.set("fixtureId", match.id);
  const called = match.convokedPlayerNames?.filter(Boolean) ?? [];
  if (called.length) {
    params.set("convoked", "1");
    for (const name of called) params.append("player", name);
  }
  return `/match-attendance?${params.toString()}`;
}

export function getMatchRegistrationPeriod(match: LeagueFixtureMatch) {
  return match.dateIso?.slice(0, 7) ?? MATCH_REGISTRATION_DEFAULT_PLAYERS_KEY;
}

export function getMatchRegistrationPlayerNames(
  match: LeagueFixtureMatch,
  playerNamesByPeriod: Record<string, string[]>,
) {
  const convokedPlayerNames = match.convokedPlayerNames?.filter(Boolean) ?? [];

  if (convokedPlayerNames.length > 0) {
    return convokedPlayerNames;
  }

  return (
    playerNamesByPeriod[getMatchRegistrationPeriod(match)] ??
    playerNamesByPeriod[MATCH_REGISTRATION_DEFAULT_PLAYERS_KEY] ??
    []
  );
}

export async function getRegistrationPlayerNamesByPeriod(
  _dataService: unknown,
  matches: LeagueFixtureMatch[],
) {
  void matches;
  return { [MATCH_REGISTRATION_DEFAULT_PLAYERS_KEY]: [] };
}

export function buildMatchRegistrationStatusByMatchKey(matches: PlayerOfMatchMatch[]) {
  return Object.fromEntries(
    matches
      .filter((match) => match.players.length > 0)
      .map((match) => [
        getMatchRegistrationStatusKey({
          date: match.date,
          rival: match.rival,
          sourceType: match.sourceType,
        }),
        {
          playersCount: match.players.length,
          registered: true,
        } satisfies MatchRegistrationStatus,
      ]),
  );
}

export function getMatchRegistrationStatusKeyForFixture(match: LeagueFixtureMatch) {
  return getMatchRegistrationStatusKey({
    date: match.dateIso ?? "",
    rival: getMatchRival(match),
    sourceType: match.competitionKind,
  });
}

function getMatchRival(match: LeagueFixtureMatch) {
  return match.localTeam === APP_TEAM_NAME ? match.visitorTeam : match.localTeam;
}

function getMatchRegistrationStatusKey({
  date,
  rival,
  sourceType,
}: {
  date: string;
  rival: string;
  sourceType: LeagueFixtureMatch["competitionKind"];
}) {
  return [date, normalizeRegistrationRivalKey(rival), sourceType].join("|");
}

function normalizeRegistrationRivalKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(club|asociacion deportiva|asoc deportiva)\s+/, "");
}
