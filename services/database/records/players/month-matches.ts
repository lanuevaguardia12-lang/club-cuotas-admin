import "server-only";
import type { FeePlayerCalculation, FeePlayerMatchSummary } from "@/types/fee-calculator";
import type { PlayerMonthMatchSummary } from "@/types/dashboard";
import {
  lookupSetsIntersect,
  buildPlayerLookupKeys,
} from "@/services/database/players/identity";

export function buildPlayerMonthMatchSummary(
  evaluatedPeriod: string,
  calculation: FeePlayerCalculation,
  summary?: FeePlayerMatchSummary,
): PlayerMonthMatchSummary {
  return {
    evaluatedPeriod,
    totalMatches: summary?.totalMatches ?? calculation.totalMatches,
    playedMatches: summary?.playedMatches ?? calculation.playedMatches,
    attendanceRate: summary?.attendanceRate ?? calculation.attendanceRate,
    presentMatches: (summary?.matches ?? calculation.matches).map((match) => ({
      ...match,
      attended: true,
    })),
    absentMatches: (summary?.absentMatches ?? []).map((match) => ({
      ...match,
      attended: false,
    })),
  };
}

export function feePlayerCalculationMatchesLookup(
  calculation: FeePlayerCalculation,
  lookupKeys: Set<string>,
) {
  return lookupSetsIntersect(
    buildPlayerLookupKeys(calculation.playerId, calculation.playerName),
    lookupKeys,
  );
}

export function feePlayerMatchSummaryMatchesLookup(
  summary: FeePlayerMatchSummary,
  lookupKeys: Set<string>,
) {
  return lookupSetsIntersect(
    buildPlayerLookupKeys(summary.playerId, summary.playerName),
    lookupKeys,
  );
}
