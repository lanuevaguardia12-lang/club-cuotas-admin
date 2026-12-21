import { APP_TEAM_NAME } from "@/lib/league-fixture";
import type { LeagueFixtureMatch } from "@/types/fixture";
import { createMatchPlayerNameResolver } from "@/services/database/matches/player-names";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import type { PlayerRecord } from "@/types/players";

/** The adjusted fixture already expands manual scorers such as “Pérez x2”. */
export function countPlayerGoals(
  player: PlayerRecord,
  roster: PlayerRecord[],
  matches: LeagueFixtureMatch[],
) {
  const resolve = createMatchPlayerNameResolver(roster);
  const key = normalizeClubPlayerName(player.name);
  const goals = matches
    .flatMap((match) => match.goalEvents)
    .filter(
      (goal) =>
        !goal.ownGoal && goal.teamName === APP_TEAM_NAME && goal.playerName.trim(),
    );
  if (!goals.length) return undefined;
  return goals.filter((goal) => normalizeClubPlayerName(resolve(goal.playerName)) === key)
    .length;
}
