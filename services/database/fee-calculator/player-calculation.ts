import { type PlayerRecord } from "@/types/players";
import { findRefundPercent } from "@/lib/fee-calculator/find-refund-percent";
import {
  type FeePlayerCalculation,
  type FeePlayerMatchSummary,
  type FeeRefundPolicyRule,
} from "@/types/fee-calculator";

/** Aplica devolución, adicionales, gastos y beneficios sin generar saldo a favor. */
export function buildPlayerFeeCalculation({
  player,
  period,
  previousPeriod,
  baseQuota,
  additionalQuota,
  benefitDiscount,
  plannedCurrentQuota,
  previousBaseQuota,
  previousQuotaWithAdjustmentsAndRefunds,
  previousCostVariance,
  attendance,
  refundPolicy,
  creditedExpenses,
  skipPreviousPeriodEffects,
}: {
  player: PlayerRecord;
  period: string;
  previousPeriod: string;
  baseQuota: number;
  additionalQuota: number;
  benefitDiscount: number;
  plannedCurrentQuota: number;
  previousBaseQuota: number;
  previousQuotaWithAdjustmentsAndRefunds: number;
  previousCostVariance: number;
  attendance: FeePlayerMatchSummary;
  refundPolicy: FeeRefundPolicyRule[];
  creditedExpenses: number;
  skipPreviousPeriodEffects?: boolean;
}): FeePlayerCalculation {
  const {
    playedMatches,
    attendanceRate,
    matches: playerMatches,
    totalMatches: totalMatchesPreviousPeriod,
  } = attendance;
  const effectiveBaseQuota = skipPreviousPeriodEffects ? plannedCurrentQuota : baseQuota;
  const effectivePreviousQuota = skipPreviousPeriodEffects
    ? 0
    : previousQuotaWithAdjustmentsAndRefunds;
  const refundBase = skipPreviousPeriodEffects ? 0 : previousBaseQuota;
  const refundPercent =
    refundBase > 0 ? findRefundPercent(refundPolicy, attendanceRate * 100) : 0;
  const refundAmount = refundBase * (refundPercent / 100);
  const expenseCredit = skipPreviousPeriodEffects ? 0 : creditedExpenses;
  const quotaWithAdjustmentsAndRefunds = Math.max(
    effectiveBaseQuota - refundAmount + additionalQuota,
    0,
  );
  const finalQuota = Math.max(
    quotaWithAdjustmentsAndRefunds - expenseCredit - benefitDiscount,
    0,
  );

  return {
    playerId: player.id,
    playerName: player.name,
    currentPeriod: period,
    previousPeriod,
    baseQuota: effectiveBaseQuota,
    additionalQuota,
    benefitDiscount,
    plannedCurrentQuota,
    previousBaseQuota: skipPreviousPeriodEffects ? 0 : previousBaseQuota,
    previousQuotaWithAdjustmentsAndRefunds: effectivePreviousQuota,
    previousCostVariance: skipPreviousPeriodEffects ? 0 : previousCostVariance,
    refundPercent,
    refundAmount,
    quotaWithAdjustmentsAndRefunds,
    expenseCredit,
    finalQuota,
    attendanceRate,
    playedMatches,
    totalMatches: totalMatchesPreviousPeriod,
    matches: playerMatches,
  };
}
