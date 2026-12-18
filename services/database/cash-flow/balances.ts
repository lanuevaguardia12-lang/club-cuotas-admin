import {
  type CashFlowTransactionType,
  type CashFlowTransactionRecord,
} from "@/types/dashboard";

/** El saldo inicial incluye únicamente movimientos anteriores al primer período visible. */
export function calculateCashFlowOpeningBalance(
  transactions: CashFlowTransactionRecord[],
  firstPeriod: string,
) {
  return transactions
    .filter((transaction) => transaction.period < firstPeriod)
    .reduce((total, transaction) => {
      return (
        total + (transaction.type === "income" ? transaction.amount : -transaction.amount)
      );
    }, 0);
}

export function sumCashFlow(
  transactions: CashFlowTransactionRecord[],
  type: CashFlowTransactionType,
) {
  return transactions
    .filter((transaction) => transaction.type === type)
    .reduce((total, transaction) => total + transaction.amount, 0);
}

export function groupByPeriod(transactions: CashFlowTransactionRecord[]) {
  const byPeriod = new Map<string, CashFlowTransactionRecord[]>();
  for (const transaction of transactions) {
    const group = byPeriod.get(transaction.period);
    if (group) group.push(transaction);
    else byPeriod.set(transaction.period, [transaction]);
  }
  return byPeriod;
}
