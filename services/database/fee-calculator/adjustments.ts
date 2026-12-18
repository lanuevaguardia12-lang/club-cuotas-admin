import { getFinalActualAmount } from "@/lib/fee-calculator/actual-amount";
import {
  type FeeCalculatorActual,
  type FeeCalculatorCost,
  type FeeCalculatorAdjustment,
} from "@/types/fee-calculator";
import { getAutoActualCostKind } from "@/lib/fee-calculator/actual-kind";
import { findActualForCost } from "@/services/database/fee-calculator/actual-lookup";
import {
  getCostSplitBetween,
  isCostActiveForPeriod,
} from "@/services/database/fee-calculator/cost-share";

/** Omite diferencias inferiores a un centavo en el desglose general. */
export function buildFeeCalculatorAdjustments(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
): FeeCalculatorAdjustment[] {
  return costs
    .filter((cost) => isCostActiveForPeriod(cost, period))
    .map((cost) => {
      const actual = findActualForCost(cost, costs, actuals, period);

      if (typeof actual?.actualUnits !== "number") {
        return null;
      }

      const { actualUnits } = actual;
      const splitBetween = getCostSplitBetween(cost);
      const forecastUnits = cost.forecastUnits;
      const unitDifference = actualUnits - forecastUnits;
      const forecastAmount = cost.amount * forecastUnits;
      const actualAmount = getFinalActualAmount(cost, actual, actualUnits);
      const forecastShare = forecastAmount / splitBetween;
      const actualShare = actualAmount / splitBetween;
      const variance = actualShare - forecastShare;

      if (Math.abs(variance) < 0.01) {
        return null;
      }

      return {
        id: `adjustment-${cost.id}-${period}`,
        name: getAdjustmentName(cost),
        sourceCostId: cost.id,
        sourceCostName: cost.name,
        type: cost.type,
        period,
        forecastUnits,
        actualUnits,
        unitDifference,
        unitAmount: cost.amount,
        forecastAmount,
        actualAmount,
        splitBetween,
        forecastShare,
        actualShare,
        variance,
      } satisfies FeeCalculatorAdjustment;
    })
    .filter((adjustment): adjustment is FeeCalculatorAdjustment => Boolean(adjustment))
    .sort((left, right) => left.name.localeCompare(right.name, "es"));
}

function getAdjustmentName(cost: FeeCalculatorCost) {
  const autoActualKind = getAutoActualCostKind(cost);

  if (autoActualKind === "court") {
    return "Ajuste cancha real";
  }

  if (autoActualKind === "coach") {
    return "Ajuste horas DT";
  }

  return `Ajuste ${cost.name}`;
}
