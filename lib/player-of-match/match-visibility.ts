import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { parseMatchDate } from "@/lib/player-of-match/format-match";

export function isCurrentPlayerOfMatch(match: PlayerOfMatchMatch) {
  return (
    match.players.length >= 2 &&
    match.votingStatus === "open" &&
    isMatchDateReached(match.date)
  );
}

export function isHistoryPlayerOfMatch(match: PlayerOfMatchMatch) {
  return (
    isMatchDateReached(match.date) &&
    (match.votingStatus === "closed" || Boolean(match.userVote) || match.totalVotes > 0)
  );
}

function isMatchDateReached(value: string) {
  const date = parseMatchDate(value);

  return !date || date.getTime() <= Date.now();
}
