import { normalizeClubPlayerName } from "@/services/database/players/identity";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import type { PlayerRecord } from "@/types/players";

/** Count podiums only after voting closes, including former roster members. */
export function buildPodiumRanking(
  playerNames: string[],
  players: PlayerRecord[],
  formattedMatches: PlayerOfMatchMatch[],
  photoMap: Map<string, string>,
) {
  const playersByNameKey = new Map(
    players.map((player) => [normalizeClubPlayerName(player.name), player]),
  );
  const rankingNames = new Map<string, string>();

  playerNames.forEach((name) => {
    const key = normalizeClubPlayerName(name);

    if (key && !rankingNames.has(key)) {
      rankingNames.set(key, name);
    }
  });

  const mvpRows = [...rankingNames.entries()].map(([key, playerName]) => ({
    firstPlaces: 0,
    photoDataUrl: photoMap.get(key),
    playerId: playersByNameKey.get(key)?.id,
    playerName,
    rank: 0,
    secondPlaces: 0,
    thirdPlaces: 0,
    totalPodiums: 0,
  }));
  const mvpRowsByKey = new Map(
    mvpRows.map((row) => [normalizeClubPlayerName(row.playerName), row]),
  );

  formattedMatches
    .filter((match) => match.votingStatus === "closed" && match.totalVotes > 0)
    .forEach((match) => {
      match.results
        .filter((result) => result.rank <= 3 && result.points > 0)
        .forEach((result) => {
          const key = normalizeClubPlayerName(result.playerName);
          const row = mvpRowsByKey.get(key);

          if (!row) {
            return;
          }

          if (result.rank === 1) {
            row.firstPlaces += 1;
          } else if (result.rank === 2) {
            row.secondPlaces += 1;
          } else if (result.rank === 3) {
            row.thirdPlaces += 1;
          }

          row.totalPodiums += 1;
        });
    });

  return mvpRows
    .filter((row) => row.totalPodiums > 0)
    .sort(
      (left, right) =>
        right.totalPodiums - left.totalPodiums ||
        right.firstPlaces - left.firstPlaces ||
        right.secondPlaces - left.secondPlaces ||
        right.thirdPlaces - left.thirdPlaces ||
        left.playerName.localeCompare(right.playerName, "es"),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
}
