import type { PlayerOfMatchVote } from "@/types/player-of-match";
import {
  lookupSetsIntersect,
  buildPlayerLookupKeys,
} from "@/services/database/players/identity";

export function isPlayerOfMatchVoteFromVoter(
  vote: PlayerOfMatchVote,
  voterLookupKeys: Set<string>,
) {
  return lookupSetsIntersect(
    buildPlayerLookupKeys(vote.voterUserId, vote.voterPlayerId, vote.voterName),
    voterLookupKeys,
  );
}
