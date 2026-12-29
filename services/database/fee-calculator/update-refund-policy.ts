import "server-only";
import type { UpdateFeeRefundPolicyInput } from "@/types/fee-calculator";
import { normalizeFeeRefundPolicyInput } from "@/services/database/records/fees/refund-policy";
import { FinanceStore } from "@/services/database/finance-store";

export async function updateFeeRefundPolicy(
  input: UpdateFeeRefundPolicyInput,
): Promise<void> {
  const rules = normalizeFeeRefundPolicyInput(input);

  await new FinanceStore().replace(
    "refund_policy",
    rules.map((rule, index) => ({ ...rule, id: `rule-${index}` })),
  );
}
