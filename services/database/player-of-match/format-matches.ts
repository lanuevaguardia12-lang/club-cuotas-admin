import type { PlayerOfMatchVote, PlayerOfMatchMatch } from "@/types/player-of-match";
import type { MatchRecord } from "@/types/match-attendance";
import {
  getPlayerOfMatchSourceLabel,
  isEditablePlayerOfMatchRecord,
} from "@/services/database/player-of-match/match-identity";
import { getPlayerOfMatchVotingWindow } from "@/services/database/player-of-match/voting-window";
import { buildPlayerOfMatchResults } from "@/services/database/player-of-match/match-results";
import { indexMatchVotes } from "@/services/database/player-of-match/votes-by-match";

/** Format match cards independently of the full season rankings. */
export function formatMatches(
  matches: MatchRecord[],
  votes: PlayerOfMatchVote[],
  voterVotes: PlayerOfMatchVote[] = [],
  playerPhotoMap = new Map<string, string>(),
) {
  const groups = indexMatchVotes(matches, votes, voterVotes);
  return [...matches]
    .sort((left, right) => right.date.localeCompare(left.date))
    .map<PlayerOfMatchMatch>((match) => {
      const votingWindow = getPlayerOfMatchVotingWindow(match);
      const { votes: matchVotes, userVote } = groups.get(match)!;
      const sourceType = match.sourceType ?? "league";

      return {
        id: match.id,
        title: `MVP vs ${match.rival}`,
        date: match.date,
        period: match.period,
        rival: match.rival,
        sourceType,
        sourceLabel: match.sourceLabel ?? getPlayerOfMatchSourceLabel(sourceType),
        resultLabel: match.resultLabel ?? "Pendiente",
        players: match.players,
        ...buildPlayerOfMatchResults(match, matchVotes, playerPhotoMap),
        totalVoters: matchVotes.length,
        canEdit: isEditablePlayerOfMatchRecord(match),
        userVote,
        votingEndsAt: votingWindow.endsAt,
        votingStartsAt: votingWindow.startsAt,
        votingStatus: votingWindow.status,
      };
    });
}
