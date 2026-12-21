import { type LeagueFixtureMatch } from "@/types/fixture";

export function getMatchRival(match: LeagueFixtureMatch, teamName: string) {
  return sameTeam(match.localTeam, teamName) ? match.visitorTeam : match.localTeam;
}

export function normalizeName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sameTeam(first: string, second: string) {
  return normalizeName(first) === normalizeName(second);
}
