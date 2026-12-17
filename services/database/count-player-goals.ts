import { APP_TEAM_NAME } from "@/lib/league-fixture";
import type { LeagueFixtureMatch } from "@/types/fixture";
import {
  createMatchPlayerNameResolver,
  normalizeClubPlayerName,
  type PlayerRecord,
} from "@/services/database/record-codecs";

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
