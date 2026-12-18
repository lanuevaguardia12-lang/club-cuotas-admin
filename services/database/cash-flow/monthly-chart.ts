import {
  type CashFlowConceptSeries,
  type CashFlowMonthlyPoint,
  type CashFlowTransactionRecord,
} from "@/types/dashboard";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import {
  otherExpensesKey,
  getCashFlowExpenseKey,
} from "@/services/database/cash-flow/expense-series";
import { sumCashFlow } from "@/services/database/cash-flow/balances";
import { getCashFlowProjectionPeriods } from "@/lib/cash-flow/periods";
import { formatPeriodLabel } from "@/lib/cash-flow/format";

/** Reutiliza el índice mensual para las proyecciones móvil y anual, conservando el orden de suma. */
export function buildCashFlowMonthlyChart(
  byPeriod: ReadonlyMap<string, CashFlowTransactionRecord[]>,
  selectedPeriod = getCurrentPeriod(),
  expenseSeries: CashFlowConceptSeries[],
  periods = getCashFlowProjectionPeriods(selectedPeriod),
  openingCashBalance = 0,
): CashFlowMonthlyPoint[] {
  const expenseSeriesKeys = new Set(expenseSeries.map((series) => series.key));
  const hasOtherExpenses = expenseSeriesKeys.has(otherExpensesKey);
  let cashBalance = openingCashBalance;

  return periods.map((period) => {
    const periodTransactions = byPeriod.get(period) ?? [];
    const feeIncome = periodTransactions
      .filter(
        (transaction) =>
          transaction.source === "fee-calculator" && transaction.type === "income",
      )
      .reduce((total, transaction) => total + transaction.amount, 0);
    const ingresos = sumCashFlow(periodTransactions, "income");
    const additionalIncome = ingresos - feeIncome;
    const gastos = sumCashFlow(periodTransactions, "expense");
    const balance = ingresos - gastos;
    const openingCashBalance = cashBalance;
    cashBalance += balance;
    const expenseValues = expenseSeries.reduce<Record<string, number>>(
      (values, series) => {
        values[series.key] = 0;

        return values;
      },
      {},
    );

    periodTransactions
      .filter((transaction) => transaction.type === "expense")
      .forEach((transaction) => {
        const key = getCashFlowExpenseKey(transaction.concept);
        const targetKey =
          expenseSeriesKeys.has(key) || !hasOtherExpenses ? key : otherExpensesKey;

        if (targetKey in expenseValues) {
          expenseValues[targetKey] += transaction.amount;
        }
      });

    return {
      period,
      label: formatPeriodLabel(period),
      feeIncome,
      additionalIncome,
      ingresos,
      gastos,
      balance,
      openingCashBalance,
      cashBalance,
      negativeCashBalance: cashBalance < 0 ? cashBalance : null,
      ...expenseValues,
    };
  });
}
