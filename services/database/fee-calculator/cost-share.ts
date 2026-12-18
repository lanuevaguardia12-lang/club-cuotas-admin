import { getFinalActualAmount } from "@/lib/fee-calculator/actual-amount";
import { type PlayerRecord } from "@/types/players";
import {
  buildPlayerLookupKeys,
  lookupSetsIntersect,
} from "@/services/database/players/identity";
import { type FeeCalculatorActual, type FeeCalculatorCost } from "@/types/fee-calculator";
import { findActualForCost } from "@/services/database/fee-calculator/actual-lookup";

export function calculateCostShare(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  mode: "forecast" | "actual",
) {
  const actual =
    mode === "actual" ? findActualForCost(cost, costs, actuals, period) : undefined;
  const total =
    typeof actual?.actualUnits === "number"
      ? getFinalActualAmount(cost, actual, actual.actualUnits)
      : cost.amount * cost.forecastUnits;
  return total / getCostSplitBetween(cost);
}

/** Un costo con asignación explícita solo se reparte entre los jugadores incluidos. */
export function calculatePlayerCostShare(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  mode: "forecast" | "actual",
  player: PlayerRecord,
) {
  if (!isCostAssignedToPlayer(cost, player)) {
    return 0;
  }

  return calculateCostShare(cost, costs, actuals, period, mode);
}

export function getCostSplitBetween(cost: FeeCalculatorCost) {
  return Math.max(cost.splitBetween, 1);
}

export function isCostAssignedToPlayer(cost: FeeCalculatorCost, player: PlayerRecord) {
  if (cost.assignedPlayerIds.length === 0) {
    return true;
  }

  const lookupKeys = buildPlayerLookupKeys(
    player.id,
    player.name,
    player.email,
    player.phone,
  );

  return cost.assignedPlayerIds.some((assignedPlayerId) =>
    lookupSetsIntersect(lookupKeys, buildPlayerLookupKeys(assignedPlayerId)),
  );
}

/** Cada repetición tiene su propia fila mensual, incluso para un costo recurrente. */
export function isCostActiveForPeriod(cost: FeeCalculatorCost, period: string) {
  if (!cost.active) {
    return false;
  }

  return period === cost.startPeriod;
}
