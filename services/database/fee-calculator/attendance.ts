import { type MatchRecord } from "@/types/match-attendance";
import { type PlayerRecord } from "@/types/players";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { type FeePlayerMatchSummary, type FeeMatchDetail } from "@/types/fee-calculator";

/** Normaliza cada lista una sola vez y cuenta al jugador una sola vez por partido. */
export function prepareAttendance(matches: MatchRecord[], period: string) {
  const games = matches.map(({ date, rival, players }) => ({
    date,
    rival,
    names: new Set(players.map((name) => normalizeClubPlayerName(name))),
  }));
  return (player: PlayerRecord): FeePlayerMatchSummary => {
    const name = normalizeClubPlayerName(player.name);
    const present: FeeMatchDetail[] = [];
    const absent: FeeMatchDetail[] = [];
    for (const game of games) {
      const details = game.names.has(name) ? present : absent;
      details.push({ date: game.date, rival: game.rival });
    }
    return {
      playerId: player.id,
      playerName: player.name,
      period,
      playedMatches: present.length,
      totalMatches: games.length,
      attendanceRate: games.length ? present.length / games.length : 0,
      matches: present,
      absentMatches: absent,
    };
  };
}
