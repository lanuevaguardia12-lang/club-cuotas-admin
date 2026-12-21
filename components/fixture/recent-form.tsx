import { type LeagueFixtureMatch } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import {
  getLastPlayedMatchesForTeam,
  getTeamMatchOutcome,
} from "@/lib/fixture/team-form";
import { getTeamDisplayName } from "@/lib/team-profiles";
import { cn } from "@/lib/utils";
import { getOutcomeClassName } from "@/components/fixture/outcome-style";

export function TeamRecentForm({
  beforeMatch,
  matches,
  teamName,
  teamProfiles,
}: {
  beforeMatch: LeagueFixtureMatch;
  matches: LeagueFixtureMatch[];
  teamName: string;
  teamProfiles: TeamProfile[];
}) {
  const recentMatches = getLastPlayedMatchesForTeam(matches, teamName, beforeMatch).slice(
    0,
    3,
  );

  return (
    <div className="grid gap-2">
      <p className="text-muted-foreground text-xs font-semibold uppercase">
        Últimos de {getTeamDisplayName(teamProfiles, teamName)}
      </p>
      {recentMatches.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {recentMatches.map((recentMatch) => {
            const outcome = getTeamMatchOutcome(recentMatch, teamName);

            return (
              <span
                key={recentMatch.id}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-semibold",
                  getOutcomeClassName(outcome.kind),
                )}
              >
                {outcome.label} vs{" "}
                {outcome.rival
                  ? getTeamDisplayName(teamProfiles, outcome.rival)
                  : outcome.rival}
              </span>
            );
          })}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">No hay partidos anteriores.</p>
      )}
    </div>
  );
}
