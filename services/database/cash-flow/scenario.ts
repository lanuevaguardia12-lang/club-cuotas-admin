import {
  type CashFlowScenario,
  type CashFlowScenarioData,
  type CashFlowTransactionRecord,
} from "@/types/dashboard";
import { buildCashFlowMetrics } from "@/services/database/cash-flow/metrics";
import { buildCashFlowMonthlySeries } from "@/services/database/cash-flow/expense-series";
import { buildCashFlowMonthlyChart } from "@/services/database/cash-flow/monthly-chart";
import { buildCashFlowConceptBreakdown } from "@/services/database/cash-flow/concept-breakdown";
import { buildCashFlowMatrixRows } from "@/services/database/cash-flow/annual-matrix";
import {
  calculateCashFlowOpeningBalance,
  sumCashFlow,
  groupByPeriod,
} from "@/services/database/cash-flow/balances";
import { expandCashFlowTransactions } from "@/services/database/cash-flow/recurring-transactions";
import { buildCashFlowCalendar } from "@/lib/cash-flow/periods";
import { isPlayerPaidExpenseTransaction } from "@/lib/cash-flow/transaction-source";

/** Los gastos que adelantaron los jugadores se muestran por separado y se descuentan de la cuota. */
export function buildCashFlowScenarioData({
  period,
  scenario,
  transactions,
  calendar,
  feeTransactions,
  expectedFeeIncome,
}: {
  period: string;
  scenario: CashFlowScenario;
  transactions: CashFlowTransactionRecord[];
  calendar: ReturnType<typeof buildCashFlowCalendar>;
  feeTransactions: CashFlowTransactionRecord[];
  expectedFeeIncome: number;
}): CashFlowScenarioData {
  const { projectionPeriods, annualPeriods, chartPeriods, ledgerPeriods } = calendar;
  const expandedTransactions = expandCashFlowTransactions(
    transactions.filter((transaction) => !isPlayerPaidExpenseTransaction(transaction)),
    ledgerPeriods,
  );
  const projectedTransactions = [...expandedTransactions, ...feeTransactions];
  const monthlySeries = buildCashFlowMonthlySeries(projectedTransactions, chartPeriods);

  const byPeriod = groupByPeriod(projectedTransactions);
  const monthlyOpeningBalance = calculateCashFlowOpeningBalance(
    projectedTransactions,
    projectionPeriods[0] ?? period,
  );
  const annualOpeningBalance = calculateCashFlowOpeningBalance(
    projectedTransactions,
    annualPeriods[0] ?? period,
  );
  const currentManualTransactions = expandedTransactions.filter(
    (transaction) => transaction.period === period,
  );
  const additionalIncome = sumCashFlow(currentManualTransactions, "income");
  const currentIncome = expectedFeeIncome + additionalIncome;
  const currentExpenses = sumCashFlow(currentManualTransactions, "expense");
  const currentBalance = currentIncome - currentExpenses;
  const currentOpeningBalance = calculateCashFlowOpeningBalance(
    projectedTransactions,
    period,
  );
  const currentCashBalance = currentOpeningBalance + currentBalance;
  const isDraft = scenario === "draft";

  return {
    scenario,
    metrics: buildCashFlowMetrics({
      currentIncome,
      currentExpenses,
      currentBalance,
      currentCashBalance,
      currentPeriod: period,
      expectedFeeIncome,
      additionalIncome,
    }),
    charts: {
      monthly: buildCashFlowMonthlyChart(
        byPeriod,
        period,
        monthlySeries,
        projectionPeriods,
        monthlyOpeningBalance,
      ),
      annual: buildCashFlowMonthlyChart(
        byPeriod,
        period,
        monthlySeries,
        annualPeriods,
        annualOpeningBalance,
      ),
      monthlySeries,
      conceptBreakdown: buildCashFlowConceptBreakdown(byPeriod.get(period) ?? []),
      matrixRows: buildCashFlowMatrixRows(projectedTransactions, annualPeriods),
    },
    transactions,
    expectedFeeIncome,
    additionalIncome,
    additionalExpenses: currentExpenses,
    emptyState: {
      title: isDraft ? "Cash Flow borrador" : "Cash Flow",
      description: isDraft
        ? "Escenario hipotetico para probar ingresos y gastos sin tocar el cashflow real."
        : "Vista financiera de cuotas esperadas, ingresos, gastos, balance y saldo.",
    },
  };
}
