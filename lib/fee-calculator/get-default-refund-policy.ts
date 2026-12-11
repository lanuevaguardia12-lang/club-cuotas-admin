import type { FeeRefundPolicyRule } from "@/types/fee-calculator";

export function getDefaultRefundPolicy(): FeeRefundPolicyRule[] {
  return [
    { fromPercent: 0, toPercent: 0, refundPercent: 38 },
    { fromPercent: 0.01, toPercent: 50, refundPercent: 23 },
    { fromPercent: 50.01, toPercent: 100, refundPercent: 0 },
  ];
}
