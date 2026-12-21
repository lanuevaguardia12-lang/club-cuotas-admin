import { type PlayerYearMonth } from "@/types/dashboard";

export function isPayablePendingMonth(month: PlayerYearMonth, currentPeriod: string) {
  return (
    month.period <= currentPeriod &&
    month.status === "unpaid" &&
    month.quotaStatus === "defined" &&
    month.amountValue > 0
  );
}

export function findPreviousMonth(months: PlayerYearMonth[], period: string) {
  return [...months].reverse().find((month) => month.period < period);
}

export function findNextMonth(months: PlayerYearMonth[], period: string) {
  return months.find((month) => month.period > period);
}
