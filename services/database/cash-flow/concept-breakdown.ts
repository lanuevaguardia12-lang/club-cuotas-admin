import { normalizeHeader } from "@/lib/normalize-text";
import {
  type CashFlowConceptBreakdownPoint,
  type CashFlowTransactionType,
  type CashFlowTransactionRecord,
} from "@/types/dashboard";

export function buildCashFlowConceptBreakdown(
  transactions: CashFlowTransactionRecord[],
): CashFlowConceptBreakdownPoint[] {
  const conceptMap = transactions.reduce<
    Map<
      string,
      {
        amount: number;
        concept: string;
        type: CashFlowTransactionType;
      }
    >
  >((items, transaction) => {
    const concept =
      transaction.source === "fee-calculator" && transaction.type === "income"
        ? "Cuotas de jugadores"
        : transaction.concept;
    const key = `${transaction.type}:${normalizeHeader(concept) || "sin_concepto"}`;
    const current = items.get(key);

    items.set(key, {
      amount: (current?.amount ?? 0) + transaction.amount,
      concept: current?.concept ?? concept,
      type: transaction.type,
    });

    return items;
  }, new Map());

  return Array.from(conceptMap.values())
    .map<CashFlowConceptBreakdownPoint>((item) => ({
      concept: item.concept,
      type: item.type,
      amount: item.amount,
      signedAmount: item.type === "income" ? item.amount : -item.amount,
    }))
    .sort((left, right) => {
      if (left.type !== right.type) {
        return left.type === "income" ? -1 : 1;
      }

      return right.amount - left.amount;
    });
}
