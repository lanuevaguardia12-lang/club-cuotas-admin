import "server-only";
import type {
  UpdateFeeCalculatorActualInput,
  FeeCalculatorActual,
} from "@/types/fee-calculator";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { normalizeFeeCalculatorActualInput } from "@/services/database/records/fees/actuals";
import { FinanceStore } from "@/services/database/finance-store";
import { createId } from "@/services/database/records/shared/id";

export async function updateFeeCalculatorActual(
  input: UpdateFeeCalculatorActualInput,
): Promise<void> {
  assertValidPeriod(input.period);

  const actual = normalizeFeeCalculatorActualInput(input);

  const now = new Date().toISOString();

  const existing = (await new FinanceStore().list<FeeCalculatorActual>("actuals")).find(
    (item) => item.costId === actual.costId && item.period === actual.period,
  );
  await new FinanceStore().save("actuals", {
    ...actual,
    id: existing?.id || createId("actual"),
    updatedAt: now,
  });
}
