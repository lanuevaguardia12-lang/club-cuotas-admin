import {
  type CashFlowMatrixRow,
  type CashFlowMonthlyPoint,
  type CashFlowTransactionType,
} from "@/types/dashboard";

export function getRowsForPeriod(
  rows: CashFlowMatrixRow[],
  period: string,
  type: CashFlowTransactionType,
) {
  return rows
    .filter((row) => row.type === type)
    .map((row) => ({
      amount: row.values[period] ?? 0,
      concept: row.concept,
    }))
    .filter((row) => row.amount > 0)
    .sort((left, right) => right.amount - left.amount);
}

export function getFinancialState(month: CashFlowMonthlyPoint) {
  if (month.cashBalance < 0) {
    return {
      detail: "El saldo final del mes queda negativo.",
      label: "Caja negativa",
      variant: "danger" as const,
    };
  }

  if (month.balance < 0) {
    return {
      detail: "El mes pierde plata, pero el saldo acumulado sigue positivo.",
      label: "Mes deficitario",
      variant: "warning" as const,
    };
  }

  return {
    detail: "El mes cierra positivo y la caja queda a favor.",
    label: "Caja positiva",
    variant: "success" as const,
  };
}
