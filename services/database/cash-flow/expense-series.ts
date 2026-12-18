import { normalizeHeader } from "@/lib/normalize-text";
import {
  type CashFlowConceptSeries,
  type CashFlowTransactionRecord,
} from "@/types/dashboard";

const cashFlowExpenseColors = [
  "#c10202",
  "#f4ce0f",
  "#8b1a1a",
  "#b45309",
  "#be123c",
  "#7f1d1d",
  "#64748b",
];

const maxCashFlowExpenseSeries = 6;

export const otherExpensesKey = "expense_otros_gastos";

export function buildCashFlowMonthlySeries(
  transactions: CashFlowTransactionRecord[],
  periods: string[],
): CashFlowConceptSeries[] {
  const periodSet = new Set(periods);
  const totalsByKey = transactions
    .filter(
      (transaction) =>
        transaction.type === "expense" && periodSet.has(transaction.period),
    )
    .reduce<
      Map<
        string,
        {
          label: string;
          total: number;
        }
      >
    >((totals, transaction) => {
      const key = getCashFlowExpenseKey(transaction.concept);
      const current = totals.get(key);

      totals.set(key, {
        label: current?.label ?? transaction.concept,
        total: (current?.total ?? 0) + transaction.amount,
      });

      return totals;
    }, new Map());
  const sorted = Array.from(totalsByKey.entries()).sort(
    ([, left], [, right]) => right.total - left.total,
  );
  const topSeries = sorted
    .slice(0, maxCashFlowExpenseSeries)
    .map<CashFlowConceptSeries>(([key, item], index) => ({
      key,
      label: item.label,
      type: "expense",
      color: cashFlowExpenseColors[index % cashFlowExpenseColors.length],
    }));

  if (sorted.length > maxCashFlowExpenseSeries) {
    topSeries.push({
      key: otherExpensesKey,
      label: "Otros gastos",
      type: "expense",
      color: cashFlowExpenseColors[cashFlowExpenseColors.length - 1],
    });
  }

  return topSeries;
}

export function getCashFlowExpenseKey(concept: string) {
  return `expense_${normalizeHeader(concept) || "sin_concepto"}`;
}
