import { type LeagueFixtureMatch } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { sameTeam } from "@/lib/fixture-plates/result/team";
import { getTeamDisplayName } from "@/lib/team-profiles";

export interface ResultView {
  isLocalTeam: boolean;
  localName: string;
  localPenaltyScore?: number;
  localScore: number;
  rivalName: string;
  visitorName: string;
  visitorPenaltyScore?: number;
  visitorScore: number;
}

export function getResultView(
  match: LeagueFixtureMatch,
  teamName: string,
  teamProfiles: TeamProfile[] = [],
): ResultView {
  const isLocalTeam = sameTeam(match.localTeam, teamName);

  return {
    isLocalTeam,
    localName: getTeamDisplayName(teamProfiles, match.localTeam),
    localPenaltyScore: match.localPenaltyScore,
    localScore: match.localScore ?? 0,
    rivalName: getTeamDisplayName(
      teamProfiles,
      isLocalTeam ? match.visitorTeam : match.localTeam,
    ),
    visitorName: getTeamDisplayName(teamProfiles, match.visitorTeam),
    visitorPenaltyScore: match.visitorPenaltyScore,
    visitorScore: match.visitorScore ?? 0,
  };
}

export function getAppTeamWonResult(result: ResultView) {
  const teamScore = result.isLocalTeam ? result.localScore : result.visitorScore;
  const rivalScore = result.isLocalTeam ? result.visitorScore : result.localScore;
  const teamPenaltyScore = result.isLocalTeam
    ? result.localPenaltyScore
    : result.visitorPenaltyScore;
  const rivalPenaltyScore = result.isLocalTeam
    ? result.visitorPenaltyScore
    : result.localPenaltyScore;

  if (teamScore !== rivalScore) {
    return teamScore > rivalScore;
  }

  if (
    typeof teamPenaltyScore === "number" &&
    typeof rivalPenaltyScore === "number" &&
    teamPenaltyScore !== rivalPenaltyScore
  ) {
    return teamPenaltyScore > rivalPenaltyScore;
  }

  return false;
}
