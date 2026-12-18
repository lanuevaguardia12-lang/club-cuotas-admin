import { type CashFlowScenario, type CashFlowTransactionType } from "@/types/dashboard";

export const typeLabels: Record<CashFlowTransactionType, string> = {
  expense: "Gasto",
  income: "Ingreso",
};

export const scenarioLabels: Record<CashFlowScenario, string> = {
  draft: "Borrador",
  real: "Real",
};

export const scenarioDescriptions: Record<CashFlowScenario, string> = {
  draft:
    "Escenario hipotético para jugar con ingresos y gastos sin tocar el cashflow real.",
  real: "Movimientos reales y datos automáticos del calculador de cuota.",
};
