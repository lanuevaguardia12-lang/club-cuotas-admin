import { playerFromId } from "@/services/database/records/players/from-id";
import "server-only";
import type { FeeRecord } from "@/services/database/records/fees/types";
import {
  buildPlayerLookupKeys,
  lookupSetsIntersect,
} from "@/services/database/players/identity";
import type { PlayerRecord } from "@/types/players";
import type { FeePlayerCalculation } from "@/types/fee-calculator";
import type { PlayerMonthMatchSummary, PlayerProfile } from "@/types/dashboard";
import {
  buildPlayerHistory,
  buildYearMonths,
} from "@/services/database/records/players/fee-history";

export function buildPlayerFromFees(
  playerId: string,
  fees: FeeRecord[],
  lookupKeys = buildPlayerLookupKeys(playerId),
): PlayerRecord | null {
  const fee = fees.find((candidate) =>
    lookupSetsIntersect(buildPlayerLookupKeys(candidate.playerId), lookupKeys),
  );

  return fee ? playerFromId(fee.playerId) : null;
}

export function buildPlayerProfile(
  player: PlayerRecord,
  fees: FeeRecord[],
  year: number,
  feeCalculations: FeePlayerCalculation[] = [],
  matchSummaries = new Map<string, PlayerMonthMatchSummary>(),
  quotaDefinitions = new Map<
    string,
    { status: "defined" | "undefined"; reason: string }
  >(),
): PlayerProfile {
  const playerFees = fees.filter((fee) => fee.playerId === player.id);

  return {
    id: player.id,
    name: player.name,
    category: player.category,
    phone: player.phone,
    observations: player.observations,
    year,
    history: buildPlayerHistory(playerFees),
    months: buildYearMonths(
      playerFees,
      year,
      feeCalculations,
      matchSummaries,
      quotaDefinitions,
    ),
  };
}
