import { logServerError } from "@/lib/log-server-error";
import type { AuthUser } from "@/types/auth";
import type { PlayerOfMatchData } from "@/types/player-of-match";
import { MatchesStore } from "@/services/database/matches-store";
import {
  buildAccountProfile,
  buildPlayerAttendanceSummary,
  countPlayerOfMatchWins,
  canonicalizeMatchRecordsPlayers,
  type AccountProfileRecord,
  type PlayerRecord,
} from "@/services/database/record-codecs";

interface ProfileSources {
  findAccount(id: string, username: string): Promise<AccountProfileRecord | undefined>;
  findPlayer(user: AuthUser): Promise<PlayerRecord | null>;
  getPlayerOfMatchData(userId: string, playerId?: string): Promise<PlayerOfMatchData>;
}

/** Assemble account details and player statistics for the shared profile cache. */
export async function loadAccountProfile(user: AuthUser, sources: ProfileSources) {
  const [account, player] = await Promise.all([
    sources.findAccount(user.id, user.username),
    user.role === "player" ? sources.findPlayer(user) : null,
  ]);
  const [attendanceMatches, playerOfMatchData] = player
    ? await Promise.all([
        new MatchesStore().list(),
        sources.getPlayerOfMatchData(user.id, user.playerId),
      ])
    : [[], null];
  const attendance = player
    ? buildPlayerAttendanceSummary(
        player,
        canonicalizeMatchRecordsPlayers(attendanceMatches, [player]),
      )
    : undefined;

  if (player && attendance) {
    await new MatchesStore()
      .saveSnapshot({
        ...attendance,
        id: `attendance-${attendance.seasonYear}-${player.id}`,
        playerId: player.id,
        playerName: player.name,
        updatedAt: new Date().toISOString(),
      })
      .catch((error) => logServerError("account.attendance_snapshot_failed", error));
  }

  return {
    profile: buildAccountProfile(
      user,
      account,
      player,
      attendance,
      player && playerOfMatchData
        ? countPlayerOfMatchWins(player, playerOfMatchData.matches)
        : 0,
    ),
    source: {
      provider: "postgresql" as const,
      status: "ready" as const,
      message: "Cuenta obtenida desde PostgreSQL.",
      cachedAt: new Date().toISOString(),
      revalidateSeconds: 0,
    },
  };
}
