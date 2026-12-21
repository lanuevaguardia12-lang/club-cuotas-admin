import "server-only";
import type { MatchRecord } from "@/types/match-attendance";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { uniquePlayerNames } from "@/services/database/matches/player-names";

export function createMatchMergeKey(match: MatchRecord) {
  return [
    match.date,
    normalizeClubPlayerName(match.rival),
    match.sourceType ?? "sin-competencia",
  ].join("|");
}

/** Une asistencias repetidas del mismo encuentro y conserva la primera hora de carga. */
export function mergeMatchRecords(left: MatchRecord, right: MatchRecord): MatchRecord {
  return {
    ...left,
    coachAttended: left.coachAttended || right.coachAttended,
    loadedAt: getEarliestMatchTimestamp(left.loadedAt, right.loadedAt),
    players: uniquePlayerNames([...left.players, ...right.players]),
    venue: left.venue || right.venue,
  };
}

function getEarliestMatchTimestamp(left: string, right: string) {
  const leftTime = new Date(left).getTime();
  const rightTime = new Date(right).getTime();

  if (Number.isNaN(leftTime)) {
    return right;
  }

  if (Number.isNaN(rightTime)) {
    return left;
  }

  return leftTime <= rightTime ? left : right;
}
