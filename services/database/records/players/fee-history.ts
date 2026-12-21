import "server-only";
import type { FeeRecord, FeeStatus } from "@/services/database/records/fees/types";
import type {
  PlayerFeeHistoryItem,
  PlayerMonthMatchSummary,
  PlayerYearMonth,
  PlayerPaymentStatus,
} from "@/types/dashboard";
import { compareFeesDesc } from "@/services/database/records/fees/by-player";
import { formatCurrency } from "@/lib/fee-calculator/format";
import { formatDate } from "@/services/database/records/shared/format-date";
import type { FeePlayerCalculation } from "@/types/fee-calculator";

export function buildPlayerHistory(fees: FeeRecord[]): PlayerFeeHistoryItem[] {
  return [...fees].sort(compareFeesDesc).map((fee) => ({
    id: fee.id,
    period: fee.period,
    amount: fee.amount > 0 ? formatCurrency(fee.amount) : "-",
    status: toPlayerPaymentStatus(fee.status),
    dueDate: fee.dueDate ? formatDate(fee.dueDate) : "-",
    paidAt: fee.paidAt ? formatDate(fee.paidAt) : "-",
  }));
}

export function buildYearMonths(
  fees: FeeRecord[],
  year: number,
  feeCalculations: FeePlayerCalculation[] = [],
  matchSummaries = new Map<string, PlayerMonthMatchSummary>(),
  quotaDefinitions = new Map<
    string,
    { status: "defined" | "undefined"; reason: string }
  >(),
): PlayerYearMonth[] {
  return Array.from({ length: 12 }, (_, index) => {
    const period = `${year}-${String(index + 1).padStart(2, "0")}`;
    const fee = fees.find((candidate) => candidate.period === period);
    const calculation = feeCalculations.find(
      (candidate) => candidate.currentPeriod === period,
    );
    const amountValue =
      calculation?.finalQuota ?? (fee?.amount && fee.amount > 0 ? fee.amount : 0);
    const amountSource = calculation
      ? "calculator"
      : fee?.amount && fee.amount > 0
        ? "payments"
        : "none";
    const quotaDefinition = quotaDefinitions.get(period);
    const quotaStatus =
      quotaDefinition?.status ??
      (amountSource === "calculator" || amountSource === "payments"
        ? "defined"
        : "undefined");
    const quotaStatusReason =
      quotaDefinition?.reason ||
      (quotaStatus === "undefined" ? "Falta definir la cuota de este mes." : "");

    return {
      period,
      label: formatFullMonthLabel(period),
      status: fee?.status === "paid" ? "paid" : "unpaid",
      quotaStatus,
      quotaStatusReason,
      amount: amountValue > 0 ? formatCurrency(amountValue) : "-",
      amountValue,
      amountSource,
      dueDate: fee?.dueDate ? formatDate(fee.dueDate) : formatDate(`${period}-10`),
      paidAt: fee?.paidAt ? formatDate(fee.paidAt) : "-",
      matchSummary: matchSummaries.get(period),
    };
  });
}

function toPlayerPaymentStatus(status: FeeStatus): PlayerPaymentStatus {
  if (status === "paid") {
    return "paid";
  }

  if (status === "overdue") {
    return "debt";
  }

  return "pending";
}

function formatFullMonthLabel(period: string) {
  const [year, month] = period.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);

  if (Number.isNaN(date.getTime())) {
    return period;
  }

  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
  }).format(date);
}
