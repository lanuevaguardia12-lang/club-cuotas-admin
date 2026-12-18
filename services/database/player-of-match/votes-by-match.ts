import type { PlayerOfMatchVote } from "@/types/player-of-match";
import type { MatchRecord } from "@/types/match-attendance";
import { getPlayerOfMatchRecordIdSet } from "@/services/database/player-of-match/match-identity";

/** Resolve stable and historical IDs without scanning all ballots for each match. */
export function indexMatchVotes(
  matches: MatchRecord[],
  votes: PlayerOfMatchVote[],
  voterVotes: PlayerOfMatchVote[],
) {
  type Ballots = { votes: PlayerOfMatchVote[]; userVote?: PlayerOfMatchVote };
  const byId = new Map<string, Ballots[]>();
  const groups = new Map<MatchRecord, Ballots>();
  for (const match of matches) {
    const group: Ballots = { votes: [] };
    groups.set(match, group);
    for (const id of getPlayerOfMatchRecordIdSet(match)) {
      const buckets = byId.get(id) ?? [];
      buckets.push(group);
      byId.set(id, buckets);
    }
  }
  for (const vote of votes)
    for (const group of byId.get(vote.matchId) ?? []) group.votes.push(vote);
  for (const vote of voterVotes)
    for (const group of byId.get(vote.matchId) ?? []) group.userVote ??= vote;
  return groups;
}
