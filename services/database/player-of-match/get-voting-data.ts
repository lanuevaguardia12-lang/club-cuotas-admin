import { logServerError } from "@/lib/log-server-error";
import {
  loadDisplaySources,
  type VotingReaders,
} from "@/services/database/player-of-match/load-voting-sources";
import {
  buildPlayerLookupKeys,
  playerMatchesLookup,
} from "@/services/database/players/identity";
import { buildPlayerOfMatchData } from "@/services/database/player-of-match/build-data";
import { isPlayerOfMatchVoteFromVoter } from "@/services/database/player-of-match/voter";
import { DEFAULT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";
import { normalizeDatabaseError } from "@/services/database/records/shared/database-error";
import type { PlayerOfMatchData } from "@/types/player-of-match";

/** Resolve the viewer's previous votes across historical player and account keys. */
export async function getPlayerOfMatchData(
  read: VotingReaders,
  voterUserId: string,
  voterPlayerId?: string,
): Promise<PlayerOfMatchData> {
  const cachedAt = new Date().toISOString();

  try {
    const { players, matches, votes, accountProfiles } = await loadDisplaySources(read);
    const currentProfile = accountProfiles.find(
      (profile) => profile.userId === voterUserId,
    );
    const currentPlayerLookupKeys = buildPlayerLookupKeys(
      voterPlayerId,
      voterUserId,
      currentProfile?.name,
      currentProfile?.username,
    );
    const currentPlayer = players.find((player) =>
      playerMatchesLookup(player, currentPlayerLookupKeys),
    );
    const voterLookupKeys = buildPlayerLookupKeys(
      voterUserId,
      voterPlayerId,
      currentProfile?.name,
      currentProfile?.username,
      currentPlayer?.id,
      currentPlayer?.name,
      currentPlayer?.email,
      currentPlayer?.phone,
    );
    const voterVotes = votes.filter((vote) =>
      isPlayerOfMatchVoteFromVoter(vote, voterLookupKeys),
    );

    return buildPlayerOfMatchData({
      accountProfiles,
      cachedAt,
      currentPlayerId: voterPlayerId,
      currentUserId: voterUserId,
      matches,
      players,
      revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      status: matches.length === 0 ? "empty" : "ready",
      votes,
      voterVotes,
    });
  } catch (error) {
    logServerError("mvp.data_failed", error);
    const serviceError = normalizeDatabaseError(error);

    return buildPlayerOfMatchData({
      accountProfiles: [],
      cachedAt,
      currentPlayerId: voterPlayerId,
      currentUserId: voterUserId,
      matches: [],
      message: serviceError.message,
      players: [],
      revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      status: "error",
      votes: [],
      voterVotes: [],
    });
  }
}
