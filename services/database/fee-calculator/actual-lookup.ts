import { getFinalActualAmount } from "@/lib/fee-calculator/actual-amount";
import { normalizeText } from "@/lib/normalize-text";
import { type FeeCalculatorActual, type FeeCalculatorCost } from "@/types/fee-calculator";
import { getAutoActualCostKind } from "@/lib/fee-calculator/actual-kind";

export function findActualUnitsForCost(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
) {
  return findActualForCost(cost, costs, actuals, period)?.actualUnits;
}

export function findActualAmountForCost(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
) {
  const actual = findActualForCost(cost, costs, actuals, period);

  if (!actual) {
    return undefined;
  }

  return getFinalActualAmount(cost, actual, actual.actualUnits);
}

/** Prefiere el ID exacto antes de buscar un costo automático equivalente. */
export function findActualForCost(
  cost: FeeCalculatorCost,
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  period: string,
) {
  const exactActual = actuals.find(
    (actual) => actual.costId === cost.id && actual.period === period,
  );

  if (exactActual) {
    return exactActual;
  }

  if (!getAutoActualCostKind(cost)) {
    return undefined;
  }

  return actuals.find((actual) => {
    if (actual.period !== period || actual.costId === cost.id) {
      return false;
    }

    const actualCost = costs.find((candidate) => candidate.id === actual.costId);

    return isCompatibleAutoActualCost(cost, actualCost);
  });
}

function isCompatibleAutoActualCost(
  cost: FeeCalculatorCost,
  actualCost: FeeCalculatorCost | undefined,
) {
  if (!actualCost) {
    return false;
  }

  return (
    getAutoActualCostKind(actualCost) === getAutoActualCostKind(cost) &&
    normalizeText(actualCost.name) === normalizeText(cost.name)
  );
}
