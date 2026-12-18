import { type MatchRecord } from "@/types/match-attendance";
import { type FeeCalculatorActual, type FeeCalculatorCost } from "@/types/fee-calculator";
import { getAutoActualCostKind } from "@/lib/fee-calculator/actual-kind";
import { findActualForCost } from "@/services/database/fee-calculator/actual-lookup";
import { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";

/** Indica qué costos o ajustes faltan para considerar definida la cuota. */
export function getFeeCalculatorQuotaDefinition({
  activeCosts,
  actuals,
  currentPeriod,
  effectiveActuals,
  previousPeriod,
  previousPeriodMatches,
}: {
  activeCosts: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  currentPeriod: string;
  effectiveActuals: FeeCalculatorActual[];
  previousPeriod: string;
  previousPeriodMatches: MatchRecord[];
}): { status: "defined" | "undefined"; reasons: string[] } {
  const reasons: string[] = [];
  const currentCosts = activeCosts.filter((cost) =>
    isCostActiveForPeriod(cost, currentPeriod),
  );

  if (currentCosts.length === 0) {
    reasons.push("Faltan gastos definidos para este mes.");
  }

  const previousCosts = activeCosts.filter((cost) =>
    isCostActiveForPeriod(cost, previousPeriod),
  );

  if (previousCosts.length === 0) {
    return {
      status: reasons.length > 0 ? "undefined" : "defined",
      reasons,
    };
  }

  const requiredActualKinds = [
    { kind: "court" as const, label: "cancha" },
    { kind: "coach" as const, label: "DT" },
  ];

  for (const required of requiredActualKinds) {
    const cost = previousCosts.find(
      (candidate) => getAutoActualCostKind(candidate) === required.kind,
    );

    if (!cost) {
      reasons.push(`Falta el costo de ${required.label} del mes anterior.`);
      continue;
    }

    const explicitActual = findActualForCost(cost, activeCosts, actuals, previousPeriod);
    const effectiveActual = findActualForCost(
      cost,
      activeCosts,
      effectiveActuals,
      previousPeriod,
    );
    const canUseInferredActual = previousPeriodMatches.length > 0 && effectiveActual;

    if (!explicitActual && !canUseInferredActual) {
      reasons.push(`Falta cargar el ajuste real de ${required.label}.`);
    }
  }

  return {
    status: reasons.length > 0 ? "undefined" : "defined",
    reasons,
  };
}
