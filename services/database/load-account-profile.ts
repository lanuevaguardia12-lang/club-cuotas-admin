import { logServerError } from "@/lib/log-server-error";
import type { AuthUser } from "@/types/auth";
import type { PlayerSportsSummary } from "@/services/database/build-player-sports-profile";
import { MatchesStore } from "@/services/database/matches-store";
import {
  buildAccountProfile,
  type AccountProfileRecord,
} from "@/services/database/records/accounts/profile";
import { buildPlayerAttendanceSummary } from "@/services/database/player-of-match/attendance-summary";
import { canonicalizeMatchRecordsPlayers } from "@/services/database/matches/player-names";
import type { PlayerRecord } from "@/types/players";

interface ProfileSources {
  findAccount(id: string, username: string): Promise<AccountProfileRecord | undefined>;
  findPlayer(user: AuthUser): Promise<PlayerRecord | null>;
  getPlayerSportsProfile(playerId: string): Promise<PlayerSportsSummary>;
}

/** Assemble account details and player statistics for the shared profile cache. */
export async function loadAccountProfile(user: AuthUser, sources: ProfileSources) {
  const [account, player] = await Promise.all([
    sources.findAccount(user.id, user.username),
    user.role === "player" ? sources.findPlayer(user) : null,
  ]);
  const sports = player
    ? await sources.getPlayerSportsProfile(player.id).catch((error) => {
        logServerError("player.sports_profile_failed", error);
        return undefined;
      })
    : undefined;
  const attendance =
    sports?.attendance ??
    (player
      ? buildPlayerAttendanceSummary(
          player,
          canonicalizeMatchRecordsPlayers(await new MatchesStore().list(), [player]),
        )
      : undefined);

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
    profile: buildAccountProfile(user, account, player, attendance, sports),
    source: {
      provider: "postgresql" as const,
      status: "ready" as const,
      message: "Cuenta obtenida desde PostgreSQL.",
      cachedAt: new Date().toISOString(),
      revalidateSeconds: 0,
    },
  };
}
