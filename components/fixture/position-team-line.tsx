import { type TeamProfile } from "@/types/teams";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { getTeamDisplayName } from "@/lib/team-profiles";
import { cn } from "@/lib/utils";
import { TeamAvatar } from "@/components/fixture/team-name";

export function PositionTeamLine({
  align = "left",
  position,
  teamName,
  teamProfiles,
}: {
  align?: "left" | "right";
  position?: string;
  teamName: string;
  teamProfiles: TeamProfile[];
}) {
  const isClub = teamName === APP_TEAM_NAME;
  const displayName = getTeamDisplayName(teamProfiles, teamName);

  return (
    <div
      className={cn(
        "min-w-0 rounded-md px-3 py-2",
        align === "right" ? "text-right" : "text-left",
        isClub ? "bg-primary text-primary-foreground" : "bg-muted/60",
      )}
    >
      <div
        className={cn("flex items-center gap-2", align === "right" && "flex-row-reverse")}
      >
        <TeamAvatar teamName={teamName} teamProfiles={teamProfiles} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold" title={teamName}>
            {displayName}
          </p>
          {position ? <p className="mt-1 text-xs opacity-75">{position}</p> : null}
        </div>
      </div>
    </div>
  );
}
