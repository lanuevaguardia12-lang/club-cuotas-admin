import { type LeagueFixtureMatch } from "@/types/fixture";
import { areSameFixtureTeam } from "@/lib/fixture/team-form";

export function getMatchRival(match: LeagueFixtureMatch, teamName: string) {
  return areSameFixtureTeam(match.localTeam, teamName)
    ? match.visitorTeam
    : match.localTeam;
}
