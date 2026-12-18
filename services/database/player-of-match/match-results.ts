import type { PlayerOfMatchVote, PlayerOfMatchResult } from "@/types/player-of-match";
import type { MatchRecord } from "@/types/match-attendance";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { getPlayerOfMatchVotePoints } from "@/services/database/player-of-match/vote-points";

/** One pass tallies points, mentions and first choices. Keep historical totals for edited lineups. */
export function buildPlayerOfMatchResults(
  match: MatchRecord,
  votes: PlayerOfMatchVote[],
  photos: Map<string, string>,
) {
  const scores = new Map<
    string,
    { playerName: string; points: number; votes: number; first: number }
  >();
  for (const playerName of match.players) {
    scores.set(normalizeClubPlayerName(playerName), {
      playerName,
      points: 0,
      votes: 0,
      first: 0,
    });
  }
  let totalVotes = 0;
  for (const vote of votes) {
    const points = getPlayerOfMatchVotePoints(vote);
    totalVotes += points.first + points.second;
    const first = scores.get(normalizeClubPlayerName(vote.firstVotePlayerName));
    if (first) {
      first.first++;
      first.votes++;
      first.points += points.first;
    }
    const second = scores.get(normalizeClubPlayerName(vote.secondVotePlayerName));
    if (second) {
      second.votes++;
      second.points += points.second;
    }
  }
  const results = [...scores.values()]
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.first - a.first ||
        b.votes - a.votes ||
        a.playerName.localeCompare(b.playerName, "es"),
    )
    .map<PlayerOfMatchResult>(({ playerName, points, votes }, i) => ({
      playerName,
      photoDataUrl: photos.get(normalizeClubPlayerName(playerName)),
      points,
      rank: i + 1,
      votes,
    }));
  return { totalVotes, results };
}
