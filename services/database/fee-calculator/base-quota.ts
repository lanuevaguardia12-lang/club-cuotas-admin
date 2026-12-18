import { type PlayerRecord } from "@/types/players";
import { type FeeCalculatorActual, type FeeCalculatorCost } from "@/types/fee-calculator";
import { getPreviousPeriod } from "@/lib/fee-calculator/periods";
import {
  calculateCostShare,
  calculatePlayerCostShare,
  isCostActiveForPeriod,
} from "@/services/database/fee-calculator/cost-share";

/** Ajusta la base prevista con la diferencia entre costos reales y estimados del mes anterior. */
export function calculateAppBaseQuotaForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  player?: PlayerRecord,
) {
  const previousPeriod = getPreviousPeriod(period);
  const plannedQuota = calculateBaseQuotaForPeriod(
    costs,
    actuals,
    period,
    "forecast",
    player,
  );
  const previousPlannedQuota = calculateBaseQuotaForPeriod(
    costs,
    actuals,
    previousPeriod,
    "forecast",
    player,
  );
  const previousActualQuota = calculateBaseQuotaForPeriod(
    costs,
    actuals,
    previousPeriod,
    "actual",
    player,
  );

  return Math.max(plannedQuota + previousActualQuota - previousPlannedQuota, 0);
}

export function calculateBaseQuotaForPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
  mode: "forecast" | "actual",
  player?: PlayerRecord,
) {
  return costs
    .filter((cost) => cost.type !== "custom" && isCostActiveForPeriod(cost, period))
    .reduce(
      (total, cost) =>
        total +
        (player
          ? calculatePlayerCostShare(cost, costs, actuals, period, mode, player)
          : calculateCostShare(cost, costs, actuals, period, mode)),
      0,
    );
}
