import type { MatchRecord } from "@/types/match-attendance";
import type { PlayerRecord } from "@/types/players";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { getArgentinaDateIso } from "@/lib/player-of-match/argentina-date";
import type { PlayerAttendanceSummary } from "@/types/account";

export const PLAYER_PROFILE_SEASON_START_DATE = "2026-08-11";

/** Prepare the season once for all players. Keep source order for matches on the same date. */
export function prepareAttendanceSummary(matches: MatchRecord[]) {
  const today = getArgentinaDateIso(new Date());
  const season = matches
    .filter(
      (match) =>
        match.date >= PLAYER_PROFILE_SEASON_START_DATE &&
        match.date <= today &&
        match.players.length > 0,
    )
    .map((match) => ({
      date: match.date,
      rival: match.rival,
      names: new Set(match.players.map(normalizeClubPlayerName)),
    }));
  const oldestFirst = [...season].sort((a, b) => a.date.localeCompare(b.date));
  const newestFirst = season.sort((a, b) => b.date.localeCompare(a.date));
  return (player: PlayerRecord): PlayerAttendanceSummary => {
    const key = normalizeClubPlayerName(player.name);
    const summary = createEmptyPlayerAttendanceSummary();
    summary.totalMatches = season.length;
    let run = 0;
    for (const match of oldestFirst) {
      if (match.names.has(key)) {
        summary.attendedMatches++;
        summary.bestStreak = Math.max(summary.bestStreak, ++run);
      } else run = 0;
    }
    if (summary.attendedMatches) {
      summary.attendanceRate = summary.attendedMatches / summary.totalMatches;
      const last = newestFirst.find((match) => match.names.has(key));
      summary.lastAttendanceDate = last?.date ?? "";
      summary.lastAttendanceRival = last?.rival ?? "";
      for (const match of newestFirst) {
        if (!match.names.has(key)) break;
        summary.currentStreak++;
      }
    }
    return summary;
  };
}

export function buildPlayerAttendanceSummary(
  player: PlayerRecord,
  matches: MatchRecord[],
): PlayerAttendanceSummary {
  return prepareAttendanceSummary(matches)(player);
}

export function createEmptyPlayerAttendanceSummary(): PlayerAttendanceSummary {
  return {
    attendedMatches: 0,
    attendanceRate: 0,
    bestStreak: 0,
    calculatedAt: new Date().toISOString(),
    currentStreak: 0,
    lastAttendanceDate: "",
    lastAttendanceRival: "",
    seasonStartDate: PLAYER_PROFILE_SEASON_START_DATE,
    seasonYear: Number(PLAYER_PROFILE_SEASON_START_DATE.slice(0, 4)),
    totalMatches: 0,
  };
}
