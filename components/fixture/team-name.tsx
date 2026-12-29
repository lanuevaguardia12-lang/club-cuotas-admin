import { type TeamProfile } from "@/types/teams";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import {
  getTeamDisplayName,
  getTeamCrestDataUrl,
  getTeamCrestFit,
} from "@/lib/team-profiles";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/brand/brand-mark";
import { getTeamInitials } from "@/lib/fixture/team";

export function TeamName({
  align = "left",
  name,
  teamProfiles,
}: {
  align?: "left" | "right";
  name: string;
  teamProfiles: TeamProfile[];
}) {
  const isClub = name === APP_TEAM_NAME;
  const displayName = getTeamDisplayName(teamProfiles, name);

  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-2",
        align === "right" ? "justify-end text-right" : "text-left",
        isClub && "text-primary font-semibold",
      )}
      title={name}
    >
      {align === "right" ? null : (
        <TeamAvatar teamName={name} teamProfiles={teamProfiles} />
      )}
      <span className="min-w-0 truncate">{displayName}</span>
      {align === "right" ? (
        <TeamAvatar teamName={name} teamProfiles={teamProfiles} />
      ) : null}
    </span>
  );
}

export function TeamAvatar({
  className,
  teamName,
  teamProfiles,
}: {
  className?: string;
  teamName: string;
  teamProfiles: TeamProfile[];
}) {
  const crestDataUrl = getTeamCrestDataUrl(teamProfiles, teamName);
  const crestFit = getTeamCrestFit(teamProfiles, teamName);

  if (crestDataUrl) {
    return (
      <span
        className={cn(
          "bg-card inline-grid size-8 shrink-0 place-items-center overflow-hidden rounded-full border",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={`Escudo de ${teamName}`}
          className="size-[92%] object-contain"
          src={crestDataUrl}
          style={{
            transform: `translate(${crestFit.offsetX}%, ${crestFit.offsetY}%) scale(${crestFit.zoom})`,
            transformOrigin: "center",
          }}
        />
      </span>
    );
  }

  if (teamName === APP_TEAM_NAME) {
    return <BrandMark className={cn("size-8 rounded-full bg-white", className)} />;
  }

  return (
    <span
      className={cn(
        "bg-muted text-muted-foreground inline-grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold",
        className,
      )}
    >
      {getTeamInitials(teamName)}
    </span>
  );
}
