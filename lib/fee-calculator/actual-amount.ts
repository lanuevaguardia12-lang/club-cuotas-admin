import type { FeeCalculatorActual, FeeCalculatorCost } from "@/types/fee-calculator";
/** Prioriza el monto manual, incluso si es cero, sobre el cálculo por unidades. */
export function getFinalActualAmount(
  cost: FeeCalculatorCost,
  actual: FeeCalculatorActual | undefined,
  actualUnits: number,
) {
  if (typeof actual?.actualAmount === "number" && Number.isFinite(actual.actualAmount)) {
    return Math.max(actual.actualAmount, 0);
  }

  return cost.amount * actualUnits;
}
