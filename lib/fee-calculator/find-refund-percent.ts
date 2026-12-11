import type { FeeRefundPolicyRule } from "@/types/fee-calculator";

export function findRefundPercent(
  rules: FeeRefundPolicyRule[],
  attendancePercent: number,
) {
  const rule = rules.find(
    (candidate) =>
      attendancePercent >= candidate.fromPercent &&
      attendancePercent <= candidate.toPercent,
  );

  return rule?.refundPercent ?? 0;
}
