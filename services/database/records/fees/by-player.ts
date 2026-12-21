import "server-only";
import type { FeeRecord } from "@/services/database/records/fees/types";

interface FeeSummary {
  currentFee?: FeeRecord;
  latestFee?: FeeRecord;
  latestPaidFee?: FeeRecord;
  hasOverdue: boolean;
}

/** Una pasada por el historial. Ante períodos o fechas repetidas, conserva el primer registro. */
export function summarizePlayerFees(fees: FeeRecord[], period: string) {
  const summaries = new Map<string, FeeSummary>();
  for (const fee of fees) {
    const summary: FeeSummary = summaries.get(fee.playerId) ?? { hasOverdue: false };
    if (fee.period === period) summary.currentFee ??= fee;
    if (!summary.latestFee || compareFeesDesc(fee, summary.latestFee) < 0)
      summary.latestFee = fee;
    if (fee.status === "overdue") summary.hasOverdue = true;
    if (
      fee.status === "paid" &&
      (!summary.latestPaidFee || compareFeesDesc(fee, summary.latestPaidFee) < 0)
    )
      summary.latestPaidFee = fee;
    summaries.set(fee.playerId, summary);
  }
  return summaries;
}

export function compareFeesDesc(a: FeeRecord, b: FeeRecord) {
  const aDate = a.paidAt ?? a.dueDate ?? `${a.period}-01`;
  const bDate = b.paidAt ?? b.dueDate ?? `${b.period}-01`;

  return bDate.localeCompare(aDate);
}
