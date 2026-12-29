import "server-only";
import type {
  UpsertFeeCalculatorCostInput,
  FeeCalculatorCost,
} from "@/types/fee-calculator";
import { normalizeFeeCalculatorCostInput } from "@/services/database/records/fees/cost-input";
import { FinanceStore } from "@/services/database/finance-store";
import { createId } from "@/services/database/records/shared/id";
import { updateCostAndBenefits } from "@/services/database/fee-calculator/save-cost-with-benefits";

export async function upsertFeeCalculatorCost(
  input: UpsertFeeCalculatorCostInput,
): Promise<void> {
  const cost = normalizeFeeCalculatorCostInput(input);

  const now = new Date().toISOString();

  const existing = (await new FinanceStore().list<FeeCalculatorCost>("costs")).find(
    (item) => item.id === cost.id,
  );
  const next = {
    ...cost,
    id: cost.id || createId("cost"),
    active: existing?.active ?? true,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  await updateCostAndBenefits(next);
}

export async function deleteFeeCalculatorCost(costId: string): Promise<void> {
  const store = new FinanceStore();
  const existing = (await store.list<FeeCalculatorCost>("costs")).find(
    (item) => item.id === costId,
  );
  if (!existing) return;
  const next = { ...existing, active: false, updatedAt: new Date().toISOString() };
  await updateCostAndBenefits(next);
}
