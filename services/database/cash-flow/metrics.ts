import { type CashFlowMetric } from "@/types/dashboard";
import { formatCurrency } from "@/lib/fee-calculator/format";
import { formatPeriodLabel } from "@/lib/cash-flow/format";

export function buildCashFlowMetrics({
  currentIncome,
  currentExpenses,
  currentBalance,
  currentCashBalance,
  currentPeriod,
  expectedFeeIncome,
  additionalIncome,
}: {
  currentIncome: number;
  currentExpenses: number;
  currentBalance: number;
  currentCashBalance: number;
  currentPeriod: string;
  expectedFeeIncome: number;
  additionalIncome: number;
}): CashFlowMetric[] {
  return [
    {
      id: "income",
      title: "Ingresos",
      value: formatCurrency(currentIncome),
      detail: `${formatCurrency(expectedFeeIncome)} cuotas + ${formatCurrency(additionalIncome)} extra`,
      tone: "success",
    },
    {
      id: "expenses",
      title: "Gastos",
      value: formatCurrency(currentExpenses),
      detail: formatPeriodLabel(currentPeriod),
      tone: currentExpenses > 0 ? "warning" : "neutral",
    },
    {
      id: "balance",
      title: "Balance",
      value: formatCurrency(currentBalance),
      detail: "Ingresos menos gastos",
      tone: currentBalance < 0 ? "danger" : "success",
    },
    {
      id: "cash",
      title: "Saldo",
      value: formatCurrency(currentCashBalance),
      detail: `Saldo final de ${formatPeriodLabel(currentPeriod)}`,
      tone: currentCashBalance < 0 ? "danger" : "neutral",
    },
  ];
}
