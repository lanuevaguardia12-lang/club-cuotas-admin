import { type LeagueFixtureMatch } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { cn } from "@/lib/utils";
import { MatchScore, MatchTeamScore } from "@/components/fixture/match-score";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { getTeamDisplayName } from "@/lib/team-profiles";
import { TeamAvatar } from "@/components/fixture/team-name";

export function MatchTeamsCard({
  className,
  match,
  teamProfiles,
}: {
  className?: string;
  match: LeagueFixtureMatch;
  teamProfiles: TeamProfile[];
}) {
  return (
    <div className={cn("grid min-w-0 gap-2 md:hidden", className)}>
      <MatchTeamLine
        label="Local"
        penaltyScore={match.localPenaltyScore}
        score={match.localScore}
        showScore={match.status === "played"}
        teamName={match.localTeam}
        teamProfiles={teamProfiles}
      />
      {match.status === "played" ? null : (
        <div className="text-muted-foreground flex items-center justify-center">
          <MatchScore match={match} />
        </div>
      )}
      <MatchTeamLine
        label="Visita"
        penaltyScore={match.visitorPenaltyScore}
        score={match.visitorScore}
        showScore={match.status === "played"}
        teamName={match.visitorTeam}
        teamProfiles={teamProfiles}
      />
    </div>
  );
}

function MatchTeamLine({
  label,
  penaltyScore,
  score,
  showScore,
  teamName,
  teamProfiles,
}: {
  label: string;
  penaltyScore?: number;
  score?: number;
  showScore: boolean;
  teamName: string;
  teamProfiles: TeamProfile[];
}) {
  const isClub = teamName === APP_TEAM_NAME;
  const displayName = getTeamDisplayName(teamProfiles, teamName);

  return (
    <div
      className={cn(
        "flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-md px-3 py-2 text-sm",
        isClub ? "bg-primary text-primary-foreground" : "bg-muted/60",
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <TeamAvatar teamName={teamName} teamProfiles={teamProfiles} />
        <div className="min-w-0">
          <p className="truncate font-semibold" title={teamName}>
            {displayName}
          </p>
          <p className="text-xs opacity-75">{label}</p>
        </div>
      </div>
      {showScore ? <MatchTeamScore penaltyScore={penaltyScore} score={score} /> : null}
    </div>
  );
}
