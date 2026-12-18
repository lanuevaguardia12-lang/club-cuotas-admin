import { type FeeCalculatorCost } from "@/types/fee-calculator";
import { normalizeText } from "@/lib/normalize-text";
import { getAutoActualCostKind } from "@/lib/fee-calculator/actual-kind";

export function isCostActiveInPeriod(cost: FeeCalculatorCost, period: string) {
  return period === cost.startPeriod;
}

export function getTrackedActualCosts(
  costs: FeeCalculatorCost[],
  previousPeriod: string,
) {
  return costs.filter(
    (cost) =>
      Boolean(getAutoActualCostKind(cost)) && isCostActiveInPeriod(cost, previousPeriod),
  );
}

export function findEquivalentCostForPeriod(
  costs: FeeCalculatorCost[],
  sourceCost: FeeCalculatorCost,
  period: string,
) {
  const normalizedSourceName = normalizeText(sourceCost.name);

  return costs.find(
    (cost) =>
      cost.startPeriod === period &&
      cost.type === sourceCost.type &&
      normalizeText(cost.name) === normalizedSourceName,
  );
}

export function getRepeatablePeriods(period: string) {
  return Array.from({ length: 11 }, (_, index) => addMonths(period, index + 1));
}

function addMonths(period: string, monthsToAdd: number) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1 + monthsToAdd, 1);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
