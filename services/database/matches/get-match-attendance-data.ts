import { MatchesStore } from "@/services/database/matches-store";
import { createAttendanceRoster } from "@/services/database/matches/attendance-roster";
import type { PlayerDirectoryData } from "@/types/players";
import type { MatchAttendanceData } from "@/types/match-attendance";

/** Load the directory and recorded participants concurrently for the coach. */
export async function getMatchAttendanceData(
  getPlayers: () => Promise<PlayerDirectoryData>,
): Promise<MatchAttendanceData> {
  const [matches, directory] = await Promise.all([
    new MatchesStore().list({ includeParticipants: true }),
    getPlayers(),
  ]);
  const roster = createAttendanceRoster(directory);
  return {
    matches: matches.map(roster.forDisplay),
    players: directory.players,
    source: {
      provider: "postgresql",
      status: matches.length ? "ready" : "empty",
      message: "Partidos y asistencias.",
      cachedAt: new Date().toISOString(),
      revalidateSeconds: 0,
    },
  };
}
