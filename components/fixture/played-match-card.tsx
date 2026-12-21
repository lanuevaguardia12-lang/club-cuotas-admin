import { type LeagueFixtureMatch, type LeagueStandingRow } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { getTeamPositionLabel } from "@/lib/fixture/position";
import { cn } from "@/lib/utils";
import {
  getCompetitionCardClass,
  CompetitionBadge,
} from "@/components/fixture/competition-badge";
import { CalendarDays } from "lucide-react";
import { StatusBadge } from "@/components/fixture/status-badge";
import { PositionTeamLine } from "@/components/fixture/position-team-line";
import { MatchScore } from "@/components/fixture/match-score";
import { MatchGoalsList } from "@/components/fixture/match-goals";
import { MatchResultShareButton } from "@/components/fixture/match-result-share-button";
import { APP_TEAM_NAME } from "@/lib/fixture/team";

export function PlayedMatchCard({
  canShareAlternateResultFormats,
  match,
  rows,
  teamProfiles,
}: {
  canShareAlternateResultFormats: boolean;
  match: LeagueFixtureMatch;
  rows: LeagueStandingRow[];
  teamProfiles: TeamProfile[];
}) {
  const showPositions = match.competitionKind === "league";
  const localPosition = showPositions
    ? getTeamPositionLabel(rows, match.localTeam)
    : undefined;
  const visitorPosition = showPositions
    ? getTeamPositionLabel(rows, match.visitorTeam)
    : undefined;

  return (
    <div
      className={cn(
        "grid gap-3 rounded-md border p-3",
        getCompetitionCardClass(match.competitionKind),
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-muted-foreground flex items-center gap-2 text-xs">
          <CalendarDays className="size-3.5" />
          <span>
            {match.round}
            {match.roundDate ? ` · ${match.roundDate}` : ""}
            {match.time ? ` · ${match.time}` : ""}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <CompetitionBadge
            kind={match.competitionKind}
            competitionName={match.competitionName}
            categoryName={match.categoryName}
          />
          <StatusBadge status={match.status} />
        </div>
      </div>
      <div className="grid gap-2">
        <PositionTeamLine
          position={localPosition}
          teamName={match.localTeam}
          teamProfiles={teamProfiles}
        />
        <div className="flex justify-center">
          <MatchScore match={match} />
        </div>
        <PositionTeamLine
          position={visitorPosition}
          teamName={match.visitorTeam}
          teamProfiles={teamProfiles}
        />
      </div>
      <MatchGoalsList match={match} />
      <MatchResultShareButton
        match={match}
        showAdminFormats={canShareAlternateResultFormats}
        teamName={APP_TEAM_NAME}
        teamProfiles={teamProfiles}
      />
    </div>
  );
}
