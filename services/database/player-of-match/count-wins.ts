import { normalizeClubPlayerName } from "@/services/database/players/identity";
import type { PlayerRecord } from "@/types/players";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
/** A closed match with no points does not award a winner. */
export function countPlayerOfMatchWins(
  player: PlayerRecord,
  matches: PlayerOfMatchMatch[],
) {
  const playerKey = normalizeClubPlayerName(player.name);

  return matches.filter((match) => {
    const winner = match.results.find((result) => result.rank === 1);

    return (
      match.votingStatus === "closed" &&
      winner &&
      winner.points > 0 &&
      normalizeClubPlayerName(winner.playerName) === playerKey
    );
  }).length;
}
