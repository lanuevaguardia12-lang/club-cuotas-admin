import "server-only";
import type { LeagueCompetitionKind } from "@/types/fixture";
import type { MatchRecord } from "@/types/match-attendance";
import {
  isEditablePlayerOfMatchRecord,
  getPlayerOfMatchSourceLabel,
} from "@/services/database/player-of-match/match-identity";
import { getPeriodFromDate } from "@/services/database/records/shared/dates";

export interface PlayerOfMatchOverrideRecord {
  matchId: string;
  date: string;
  rival: string;
  sourceType: LeagueCompetitionKind;
  players: string[];
  updatedByUserId: string;
  updatedByName: string;
  updatedAt: string;
}

export function applyPlayerOfMatchOverrides(
  matches: MatchRecord[],
  overrides: PlayerOfMatchOverrideRecord[],
) {
  if (overrides.length === 0) {
    return matches;
  }

  const overridesByMatchId = new Map(
    overrides.map((override) => [override.matchId, override]),
  );

  return matches
    .map((match) => {
      const override = overridesByMatchId.get(match.id);

      if (!override || !isEditablePlayerOfMatchRecord(match)) {
        return match;
      }

      return {
        ...match,
        date: override.date,
        period: getPeriodFromDate(override.date) ?? match.period,
        rival: cleanFriendlyRival(override.rival),
        sourceType: "friendly",
        sourceLabel: getPlayerOfMatchSourceLabel("friendly"),
        resultLabel: "Sin resultado oficial",
        players: override.players,
        canEdit: true,
        loadedAt: override.updatedAt || match.loadedAt,
      } satisfies MatchRecord;
    })
    .sort((left, right) => left.date.localeCompare(right.date));
}

export function cleanFriendlyRival(value: string) {
  return value.replace(/^\s*amistoso\s*[:\-]?\s*/i, "").trim() || "Rival amistoso";
}
