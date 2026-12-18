import type { PlayerOfMatchVote } from "@/types/player-of-match";
/** Weights of first and second choice for each voting role. */
export function getPlayerOfMatchVotePoints(vote: PlayerOfMatchVote) {
  if (vote.voterRole === "coach") {
    return {
      first: 4,
      second: 2,
    };
  }

  if (vote.voterRole === "fan") {
    return {
      first: 1,
      second: 1,
    };
  }

  return {
    first: 2,
    second: 1,
  };
}
