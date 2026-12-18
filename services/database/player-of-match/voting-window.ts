import type { MatchRecord } from "@/types/match-attendance";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import { getArgentinaDateIso } from "@/lib/player-of-match/argentina-date";
const PLAYER_OF_MATCH_VOTING_WINDOW_DAYS = 4;

/** Voting ends at midnight in Buenos Aires, including the cutoff instant. */
export function getPlayerOfMatchVotingWindow(match: MatchRecord) {
  const startsAtDate = parseVotingStartDate(match.loadedAt) ?? new Date();
  const safeStartDate = !Number.isNaN(startsAtDate.getTime()) ? startsAtDate : new Date();
  const endsAtDate = getArgentinaMidnightAfterDays(
    safeStartDate,
    PLAYER_OF_MATCH_VOTING_WINDOW_DAYS,
  );
  const now = Date.now();
  const hasEnoughPlayers = match.players.length >= 2;
  const status: PlayerOfMatchMatch["votingStatus"] =
    !hasEnoughPlayers || now < safeStartDate.getTime()
      ? "scheduled"
      : now <= endsAtDate.getTime()
        ? "open"
        : "closed";

  return {
    endsAt: endsAtDate.toISOString(),
    isOpen: status === "open",
    startsAt: safeStartDate.toISOString(),
    status,
  };
}

function parseVotingStartDate(value: string) {
  if (!value) {
    return undefined;
  }

  const date = value.includes("T")
    ? new Date(value)
    : new Date(`${value}T00:00:00-03:00`);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

function getArgentinaMidnightAfterDays(date: Date, days: number) {
  const dateIso = getArgentinaDateIso(date);
  const [year, month, day] = dateIso.split("-").map(Number);
  const nextDate = new Date(Date.UTC(year, month - 1, day + days, 12));
  const nextDateIso = getArgentinaDateIso(nextDate);

  return new Date(`${nextDateIso}T00:00:00-03:00`);
}

export function isPlayerOfMatchVotingOpen(match: MatchRecord) {
  return getPlayerOfMatchVotingWindow(match).isOpen;
}
