import "server-only";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import {
  isEligiblePlayerOfMatchReminderMatch,
  isMatchDateReached,
} from "@/lib/notifications/mvp/timing";

export function buildRecipientNotificationMatches(
  globalEligibleMatches: PlayerOfMatchMatch[],
  userMatches: PlayerOfMatchMatch[],
) {
  if (globalEligibleMatches.length === 0) {
    return userMatches;
  }

  const userMatchesById = new Map(userMatches.map((match) => [match.id, match]));

  return globalEligibleMatches.map((globalMatch) => {
    const userMatch = userMatchesById.get(globalMatch.id);

    return {
      ...globalMatch,
      userVote: userMatch?.userVote,
    };
  });
}

export function getNoPendingMatchReasons(matches: PlayerOfMatchMatch[]) {
  const reasons = new Set<string>();
  const eligibleMatches = matches.filter(isEligiblePlayerOfMatchReminderMatch);

  if (eligibleMatches.length > 0 && eligibleMatches.every((match) => match.userVote)) {
    reasons.add("already-voted");
  }

  if (matches.length === 0) {
    reasons.add("no-matches");
  }

  if (matches.some((match) => match.players.length < 2)) {
    reasons.add("not-enough-players");
  }

  if (matches.some((match) => match.votingStatus === "scheduled")) {
    reasons.add("voting-scheduled");
  }

  if (matches.some((match) => match.votingStatus === "closed")) {
    reasons.add("voting-closed");
  }

  if (
    matches.some(
      (match) => match.votingStatus === "open" && !isMatchDateReached(match.date),
    )
  ) {
    reasons.add("match-date-not-reached");
  }

  if (reasons.size === 0) {
    reasons.add("no-pending-matches");
  }

  return [...reasons];
}
