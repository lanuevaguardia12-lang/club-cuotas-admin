import { type CashFlowData, type CashFlowTransactionRecord } from "@/types/dashboard";
import { buildCashFlowScenarioData } from "@/services/database/cash-flow/scenario";
import { buildFeeIncomeTransactions } from "@/services/database/cash-flow/fee-income";
import { buildCashFlowCalendar } from "@/lib/cash-flow/periods";

/** Prepara las mismas cuotas y períodos para las dos vistas sin mezclar sus movimientos. */
export function buildCashFlowData({
  period,
  transactions,
  draftTransactions,
  feeIncomeByPeriod,
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  transactions: CashFlowTransactionRecord[];
  draftTransactions: CashFlowTransactionRecord[];
  feeIncomeByPeriod: Map<string, number>;
  status: CashFlowData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): CashFlowData {
  const common = {
    period,
    calendar: buildCashFlowCalendar(period),
    feeTransactions: buildFeeIncomeTransactions(feeIncomeByPeriod),
    expectedFeeIncome: feeIncomeByPeriod.get(period) ?? 0,
  };
  const realScenario = buildCashFlowScenarioData({
    ...common,
    scenario: "real",
    transactions,
  });
  const draftScenario = buildCashFlowScenarioData({
    ...common,
    scenario: "draft",
    transactions: draftTransactions,
  });

  return {
    ...realScenario,
    period,
    draft: draftScenario,
    source: {
      provider: "postgresql",
      status,
      message,
      cachedAt,
      revalidateSeconds,
    },
  };
}
