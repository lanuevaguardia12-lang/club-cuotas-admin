import type { PlayerRecord } from "@/types/players";
import type { MatchRecord } from "@/types/match-attendance";
import type { AccountProfileRecord } from "@/services/database/records/accounts/profile";
import type { PlayerOfMatchMatch, PlayerOfMatchRankings } from "@/types/player-of-match";
import { buildAttendanceRankings } from "@/services/database/player-of-match/attendance-rankings";
import { buildPodiumRanking } from "@/services/database/player-of-match/podium-ranking";
import {
  normalizeClubPlayerName,
  buildPlayerLookupKeys,
  playerMatchesLookup,
} from "@/services/database/players/identity";

export function buildPlayerOfMatchRankings({
  accountProfiles,
  photoMap,
  playerNames,
  currentPlayerId,
  currentUserId,
  formattedMatches,
  matches,
  players,
}: {
  photoMap: Map<string, string>;
  playerNames: string[];
  accountProfiles: AccountProfileRecord[];
  currentPlayerId?: string;
  currentUserId: string;
  formattedMatches: PlayerOfMatchMatch[];
  matches: MatchRecord[];
  players: PlayerRecord[];
}): PlayerOfMatchRankings {
  const mvp = buildPodiumRanking(playerNames, players, formattedMatches, photoMap);
  const { streaks, historicalStreaks, attendance } = buildAttendanceRankings(
    players,
    matches,
    photoMap,
  );
  const currentProfile = accountProfiles.find(
    (profile) => profile.userId === currentUserId,
  );
  const currentLookupKeys = buildPlayerLookupKeys(
    currentPlayerId,
    currentUserId,
    currentProfile?.name,
    currentProfile?.username,
  );
  const currentPlayer = players.find((player) =>
    playerMatchesLookup(player, currentLookupKeys),
  );
  const currentStreak = currentPlayer
    ? streaks.find((row) => row.playerId === currentPlayer.id)
    : undefined;
  const currentAttendance = currentPlayer
    ? attendance.find((row) => row.playerId === currentPlayer.id)
    : undefined;

  return {
    attendance,
    currentPlayer:
      currentPlayer && currentAttendance
        ? {
            attendanceRank: currentAttendance.rank,
            attendanceRate: currentAttendance.attendanceRate,
            attendedMatches: currentAttendance.attendedMatches,
            bestStreak:
              historicalStreaks.find((row) => row.playerId === currentPlayer.id)
                ?.bestStreak ?? 0,
            currentStreak: currentStreak?.currentStreak ?? 0,
            photoDataUrl:
              currentStreak?.photoDataUrl ??
              photoMap.get(normalizeClubPlayerName(currentPlayer.name)),
            playerId: currentPlayer.id,
            playerName: currentPlayer.name,
            streakRank: currentStreak?.rank,
            totalMatches: currentAttendance.totalMatches,
          }
        : undefined,
    historicalStreaks,
    mvp,
    streaks,
  };
}
