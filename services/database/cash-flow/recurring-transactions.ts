import { type CashFlowTransactionRecord } from "@/types/dashboard";
import { getPeriodsBetween } from "@/lib/cash-flow/periods";

/** Expande las repeticiones dentro del horizonte y ajusta el día al último día válido del mes. */
export function expandCashFlowTransactions(
  transactions: CashFlowTransactionRecord[],
  periods: string[],
): CashFlowTransactionRecord[] {
  const periodSet = new Set(periods);

  return transactions.flatMap((transaction) => {
    const transactionPeriods = transaction.repeatsMonthly
      ? getPeriodsBetween(transaction.startPeriod, transaction.endPeriod)
      : [transaction.period];

    return transactionPeriods
      .filter((period) => periodSet.has(period))
      .map((period) => ({
        ...transaction,
        id:
          transaction.repeatsMonthly && period !== transaction.period
            ? `${transaction.id}-${period}`
            : transaction.id,
        period,
        date: getCashFlowDateForPeriod(transaction.date, period),
      }));
  });
}

function getCashFlowDateForPeriod(date: string | undefined, period: string) {
  if (!date) {
    return `${period}-01`;
  }

  const day = Number(date.slice(8, 10)) || 1;
  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();

  return `${period}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}
