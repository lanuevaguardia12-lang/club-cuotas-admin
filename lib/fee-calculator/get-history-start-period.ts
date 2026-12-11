import type { FeeCalculatorActual, FeeCalculatorCost } from "@/types/fee-calculator";

export function getFeeCalculatorHistoryStartPeriod(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  targetPeriod: string,
) {
  const dataPeriods = [
    ...costs.map((cost) => cost.startPeriod),
    ...actuals.map((actual) => actual.period),
  ]
    .filter((period) => period <= targetPeriod)
    .sort();

  return dataPeriods[0] ?? targetPeriod;
}
