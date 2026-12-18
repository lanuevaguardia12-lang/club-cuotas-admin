import {
  loadDisplaySources,
  type VotingReaders,
} from "@/services/database/player-of-match/load-voting-sources";
import { buildPlayerSportsProfile } from "@/services/database/build-player-sports-profile";
import { formatMatches } from "@/services/database/player-of-match/format-matches";

/** Individual profiles need match results but never the club-wide rankings. */
export async function getPlayerSportsProfile(playerId: string, read: VotingReaders) {
  const sources = await loadDisplaySources(read);
  return buildPlayerSportsProfile(playerId, {
    ...sources,
    data: { matches: formatMatches(sources.matches, sources.votes) },
  });
}
