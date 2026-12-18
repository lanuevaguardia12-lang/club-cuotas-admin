import type { MatchRecord } from "@/types/match-attendance";
import type { LeagueCompetitionKind } from "@/types/fixture";

export function isEditablePlayerOfMatchRecord(match: MatchRecord) {
  return Boolean(match.canEdit && match.sourceType === "friendly");
}

export function getPlayerOfMatchRecordIdSet(match: MatchRecord) {
  return new Set([match.id, ...(match.legacyIds ?? [])].filter(Boolean));
}

export function findPlayerOfMatchRecordById(matches: MatchRecord[], matchId: string) {
  return matches.find((match) => getPlayerOfMatchRecordIdSet(match).has(matchId));
}

export function getPlayerOfMatchSourceLabel(kind: LeagueCompetitionKind) {
  return {
    cup: "Copa",
    friendly: "Amistoso",
    league: "Liga",
  }[kind];
}
