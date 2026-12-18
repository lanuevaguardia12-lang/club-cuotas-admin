import {
  type FeeCalculatorActual,
  type FeeCalculatorCost,
  type FeeCalculatorData,
} from "@/types/fee-calculator";
import {
  getAutoActualCostKind,
  isInferredFeeCalculatorActual,
} from "@/lib/fee-calculator/actual-kind";
import { formatNumber, formatPeriod } from "@/lib/fee-calculator/format";

export function getActualLabel(cost: FeeCalculatorCost) {
  const autoActualKind = getAutoActualCostKind(cost);

  if (autoActualKind === "court") {
    return "Canchas reales";
  }

  if (autoActualKind === "coach") {
    return "Horas reales";
  }

  return "Cantidad real";
}

export function getInferredActualUnits(cost: FeeCalculatorCost, data: FeeCalculatorData) {
  const autoActualKind = getAutoActualCostKind(cost);

  if (autoActualKind === "court") {
    return data.summary.totalLocalMatchesPreviousPeriod;
  }

  if (autoActualKind === "coach") {
    return data.summary.coachHoursPreviousPeriod;
  }

  return undefined;
}

export function getActualDetail(cost: FeeCalculatorCost, data: FeeCalculatorData) {
  const autoActualKind = getAutoActualCostKind(cost);
  const period = formatPeriod(data.previousPeriod);

  if (autoActualKind === "court") {
    return `${data.summary.totalLocalMatchesPreviousPeriod} partidos Local detectados en ${period}.`;
  }

  if (autoActualKind === "coach") {
    return `${formatNumber(data.summary.coachHoursPreviousPeriod / 3)} jornadas con DT x 3 horas en ${period}.`;
  }

  return `Valor real de ${period}.`;
}

export function getActualSourceLabel(actual?: FeeCalculatorActual) {
  if (!actual || isInferredFeeCalculatorActual(actual)) {
    return "Automático";
  }

  return "Editado";
}

export function getEditableActualNotes(actual?: FeeCalculatorActual) {
  if (!actual || isInferredFeeCalculatorActual(actual)) {
    return "";
  }

  return actual.notes;
}
