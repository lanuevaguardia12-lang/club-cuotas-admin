import { type LeagueFixtureMatch } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import {
  getLastPlayedMatchesForTeam,
  getTeamMatchOutcome,
} from "@/lib/fixture/team-form";
import { getTeamDisplayName } from "@/lib/team-profiles";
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
    <div>
      <h3>Últimos de {getTeamDisplayName(teamProfiles, teamName)}</h3>
      {recentMatches.length ? (
        <ul>
          {recentMatches.map((recent) => {
            const outcome = getTeamMatchOutcome(recent, teamName);
            return (
              <li key={recent.id}>
                <b className={getOutcomeClassName(outcome.kind)}>{outcome.label}</b>
                <span className="text-muted-foreground min-w-0">
                  {outcome.rival && getTeamDisplayName(teamProfiles, outcome.rival)}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground mt-2 text-xs">Sin partidos anteriores.</p>
      )}
    </div>
  );
}
