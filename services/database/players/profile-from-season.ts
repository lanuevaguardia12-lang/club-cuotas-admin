import "server-only";
import type { DashboardRecords } from "@/services/database/records/dashboard/build-dashboard";
import type { FeeCalculatorData, FeePlayerCalculation } from "@/types/fee-calculator";
import {
  buildPlayerLookupKeys,
  playerMatchesLookup,
} from "@/services/database/players/identity";
import {
  buildPlayerFromFees,
  buildPlayerProfile,
} from "@/services/database/records/players/profile";
import type { PlayerMonthMatchSummary } from "@/types/dashboard";
import {
  feePlayerCalculationMatchesLookup,
  feePlayerMatchSummaryMatchesLookup,
  buildPlayerMonthMatchSummary,
} from "@/services/database/records/players/month-matches";
import { buildFundraisingAccount, type buildFundraisingLedger } from "@/lib/fundraising";

export function buildPlayerProfileFromSeason(
  playerId: string,
  year: number,
  { players, fees }: DashboardRecords,
  feeCalculatorData: FeeCalculatorData[],
  ledger: ReturnType<typeof buildFundraisingLedger>,
) {
  const lookupKeys = buildPlayerLookupKeys(playerId);
  const player =
    players.find((candidate) => playerMatchesLookup(candidate, lookupKeys)) ??
    buildPlayerFromFees(playerId, fees, lookupKeys);

  if (!player) {
    return null;
  }

  const playerProfileLookupKeys = buildPlayerLookupKeys(player.id, player.name);
  const playerCalculations: FeePlayerCalculation[] = [];
  const matchSummaries = new Map<string, PlayerMonthMatchSummary>();
  const quotaDefinitions = new Map<
    string,
    { status: "defined" | "undefined"; reason: string }
  >();

  for (const periodData of feeCalculatorData) {
    quotaDefinitions.set(periodData.period, {
      status: periodData.summary.quotaStatus,
      reason: periodData.summary.quotaStatusReasons.join(" "),
    });

    const calculation = periodData.playerCalculations.find((candidate) =>
      feePlayerCalculationMatchesLookup(candidate, playerProfileLookupKeys),
    );

    if (!calculation) {
      continue;
    }

    const matchSummary = periodData.matchSummaries.find((candidate) =>
      feePlayerMatchSummaryMatchesLookup(candidate, playerProfileLookupKeys),
    );

    playerCalculations.push(calculation);
    matchSummaries.set(
      periodData.period,
      buildPlayerMonthMatchSummary(periodData.previousPeriod, calculation, matchSummary),
    );
  }

  const profile = buildPlayerProfile(
    player,
    fees,
    year,
    playerCalculations,
    matchSummaries,
    quotaDefinitions,
  );
  profile.fundraisingAccount = buildFundraisingAccount(player.id, ledger);
  return profile;
}
