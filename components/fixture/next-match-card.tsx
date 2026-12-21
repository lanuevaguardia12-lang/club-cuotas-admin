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
import { TeamRecentForm } from "@/components/fixture/recent-form";
import { MatchGoalsList } from "@/components/fixture/match-goals";
import { NextMatchShareButton } from "@/components/fixture/next-match-share-button";
import { APP_TEAM_NAME } from "@/lib/fixture/team";

export function NextMatchCard({
  match,
  matches,
  rows,
  teamProfiles,
}: {
  match: LeagueFixtureMatch;
  matches: LeagueFixtureMatch[];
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
        "grid gap-4 rounded-md border p-3",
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

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
        <PositionTeamLine
          align="right"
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

      <div className="grid gap-3 md:grid-cols-2">
        <TeamRecentForm
          teamName={match.localTeam}
          matches={matches}
          beforeMatch={match}
          teamProfiles={teamProfiles}
        />
        <TeamRecentForm
          teamName={match.visitorTeam}
          matches={matches}
          beforeMatch={match}
          teamProfiles={teamProfiles}
        />
      </div>
      <MatchGoalsList match={match} />
      <NextMatchShareButton
        match={match}
        matches={matches}
        standings={rows}
        teamName={APP_TEAM_NAME}
        teamProfiles={teamProfiles}
      />
    </div>
  );
}
