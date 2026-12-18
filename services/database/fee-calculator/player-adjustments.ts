import { getFinalActualAmount } from "@/lib/fee-calculator/actual-amount";
import { type PlayerRecord } from "@/types/players";
import { type FeeCalculatorActual, type FeeCalculatorCost } from "@/types/fee-calculator";
import { getPreviousPeriod } from "@/lib/fee-calculator/periods";
import { findActualForCost } from "@/services/database/fee-calculator/actual-lookup";
import {
  calculatePlayerCostShare,
  getCostSplitBetween,
  isCostAssignedToPlayer,
  isCostActiveForPeriod,
} from "@/services/database/fee-calculator/cost-share";

/** Compara la parte real y estimada del jugador, solo para costos con datos reales. */
export function calculatePlayerCostVarianceForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  player: PlayerRecord,
  kind: "base" | "additional" = "base",
) {
  return costs
    .filter(
      (cost) =>
        (kind === "additional" ? cost.type === "custom" : cost.type !== "custom") &&
        isCostActiveForPeriod(cost, period),
    )
    .reduce((total, cost) => {
      const actual = findActualForCost(cost, costs, actuals, period);
      if (
        typeof actual?.actualUnits !== "number" ||
        !isCostAssignedToPlayer(cost, player)
      )
        return total;
      const split = getCostSplitBetween(cost);
      const actualShare = getFinalActualAmount(cost, actual, actual.actualUnits) / split;
      const forecastShare = (cost.amount * cost.forecastUnits) / split;
      return total + actualShare - forecastShare;
    }, 0);
}

export function calculatePlayerAdditionalQuotaForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  player: PlayerRecord,
  skipPreviousPeriodEffects = false,
) {
  const planned = costs
    .filter((cost) => cost.type === "custom" && isCostActiveForPeriod(cost, period))
    .reduce(
      (total, cost) =>
        total +
        calculatePlayerCostShare(cost, costs, actuals, period, "forecast", player),
      0,
    );
  const variance = skipPreviousPeriodEffects
    ? 0
    : calculatePlayerCostVarianceForPeriod(
        costs,
        actuals,
        getPreviousPeriod(period),
        player,
        "additional",
      );
  return planned + variance;
}
