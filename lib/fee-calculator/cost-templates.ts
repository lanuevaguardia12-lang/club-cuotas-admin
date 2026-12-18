import { type FeeCalculatorData } from "@/types/fee-calculator";
import { type CostFormValues } from "@/lib/fee-calculator/cost-form-schema";

export type CostTemplate =
  | "court"
  | "coach"
  | "carnet"
  | "balls"
  | "water"
  | "cashExtra"
  | "oldRecovery"
  | "rounding"
  | "custom";

export function getDefaultCostValues(data: FeeCalculatorData): CostFormValues {
  return {
    id: "",
    name: "",
    type: "fixed",
    period: data.period,
    amount: 0,
    splitBetween: data.summary.players || 1,
    assignedPlayerIds: [],
    assignmentMode: "all_active",
    forecastUnits: 1,
    notes: "",
  };
}

export function getCostTemplate(
  data: FeeCalculatorData,
  template: CostTemplate,
): CostFormValues {
  const baseValues = getDefaultCostValues(data);
  if (template === "court") {
    return {
      ...baseValues,
      name: "Cancha",
      type: "court",
      forecastUnits: Math.max(data.summary.totalLocalMatchesPreviousPeriod, 1),
      notes: "Costo por jornada. Las canchas reales se calculan desde partidos Local.",
    };
  }

  if (template === "coach") {
    return {
      ...baseValues,
      name: "Director técnico",
      type: "coach",
      amount: 20000,
      forecastUnits: 12,
      notes: "Monto por hora. Las horas reales se calculan con Asistió joaco? x 3 horas.",
    };
  }

  if (template === "carnet") {
    return { ...baseValues, name: "Carnet", type: "fixed" };
  }

  if (template === "balls") {
    return { ...baseValues, name: "Pelotas", type: "custom" };
  }

  if (template === "water") {
    return { ...baseValues, name: "Aguas", type: "custom" };
  }

  if (template === "cashExtra") {
    return { ...baseValues, name: "Adicional Caja", type: "custom" };
  }

  if (template === "oldRecovery") {
    return { ...baseValues, name: "Recupero de gastos viejos", type: "custom" };
  }

  if (template === "rounding") {
    return { ...baseValues, name: "Redondeo", type: "custom" };
  }

  return { ...baseValues, name: "Otro gasto", type: "custom" };
}
