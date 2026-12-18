import type { PlayerRecord } from "@/types/players";
import type { MatchRecord } from "@/types/match-attendance";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { prepareAttendanceSummary } from "@/services/database/player-of-match/attendance-summary";

/** Share one season and its summaries between the three attendance tables. */
export function buildAttendanceRankings(
  players: PlayerRecord[],
  matches: MatchRecord[],
  photoMap: Map<string, string>,
) {
  const summarize = prepareAttendanceSummary(matches);
  const attendanceSummaries = players.map((player) => ({
    player,
    summary: summarize(player),
  }));
  const streaks = attendanceSummaries
    .map(({ player, summary }) => ({
      currentStreak: summary.currentStreak,
      lastAttendanceDate: summary.lastAttendanceDate,
      lastAttendanceRival: summary.lastAttendanceRival,
      photoDataUrl: photoMap.get(normalizeClubPlayerName(player.name)),
      playerId: player.id,
      playerName: player.name,
      rank: 0,
    }))
    .sort(
      (left, right) =>
        right.currentStreak - left.currentStreak ||
        right.lastAttendanceDate.localeCompare(left.lastAttendanceDate) ||
        left.playerName.localeCompare(right.playerName, "es"),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
  const historicalStreaks = attendanceSummaries
    .map(({ player, summary }) => ({
      bestStreak: summary.bestStreak,
      photoDataUrl: photoMap.get(normalizeClubPlayerName(player.name)),
      playerId: player.id,
      playerName: player.name,
      rank: 0,
    }))
    .filter((row) => row.bestStreak > 0)
    .sort(
      (left, right) =>
        right.bestStreak - left.bestStreak ||
        left.playerName.localeCompare(right.playerName, "es"),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
  const attendance = attendanceSummaries
    .map(({ player, summary }) => ({
      attendanceRate: summary.attendanceRate,
      attendedMatches: summary.attendedMatches,
      photoDataUrl: photoMap.get(normalizeClubPlayerName(player.name)),
      playerId: player.id,
      playerName: player.name,
      rank: 0,
      totalMatches: summary.totalMatches,
    }))
    .sort(
      (left, right) =>
        right.attendanceRate - left.attendanceRate ||
        right.attendedMatches - left.attendedMatches ||
        right.totalMatches - left.totalMatches ||
        left.playerName.localeCompare(right.playerName, "es"),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
  return { streaks, historicalStreaks, attendance };
}
