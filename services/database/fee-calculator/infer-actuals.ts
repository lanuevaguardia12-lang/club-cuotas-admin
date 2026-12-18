import { type MatchRecord } from "@/types/match-attendance";
import { normalizeText } from "@/lib/normalize-text";
import { type FeeCalculatorActual, type FeeCalculatorCost } from "@/types/fee-calculator";
import {
  getAutoActualCostKind,
  isInferredFeeCalculatorActual,
} from "@/lib/fee-calculator/actual-kind";
import { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";

/** Completa cancha y horas de DT a partir de partidos, respetando los valores manuales. */
export function mergeInferredFeeCalculatorActuals(
  costs: FeeCalculatorCost[],
  actuals: FeeCalculatorActual[],
  matches: MatchRecord[],
  period: string,
  requireActiveInPeriod = true,
) {
  const merged = [...actuals];

  const periodMatches = matches.filter((match) => match.period === period);
  const units = {
    court: periodMatches.filter(isLocalMatch).length,
    coach: periodMatches.filter((match) => match.coachAttended).length * 3,
  };
  costs.forEach((cost) => {
    if (requireActiveInPeriod && !isCostActiveForPeriod(cost, period)) {
      return;
    }

    const existingIndex = merged.findIndex(
      (actual) => actual.costId === cost.id && actual.period === period,
    );
    const existingActual = existingIndex >= 0 ? merged[existingIndex] : undefined;

    const autoActualKind = getAutoActualCostKind(cost);
    if (!autoActualKind) return;
    const inferredUnits = units[autoActualKind];
    if (existingActual && !isInferredFeeCalculatorActual(existingActual)) {
      return;
    }

    const inferredActual = {
      id: `auto-${cost.id}-${period}`,
      costId: cost.id,
      period,
      actualUnits: inferredUnits,
      actualAmount: cost.amount * inferredUnits,
      notes:
        autoActualKind === "coach"
          ? "Autocalculado desde Asistió joaco? x 3 horas."
          : "Autocalculado desde partidos Local.",
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      merged[existingIndex] = inferredActual;
    } else {
      merged.push(inferredActual);
    }
  });

  return merged;
}

export function isLocalMatch(match: MatchRecord) {
  return normalizeText(match.venue) === "local";
}
