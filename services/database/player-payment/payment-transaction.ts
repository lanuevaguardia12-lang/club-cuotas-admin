import {
  financeTransaction,
  inFinanceTransaction,
} from "@/services/database/finance-store";
import {
  invalidateDashboardCache,
  invalidatePremiumCache,
  invalidateFeeCalculatorCache,
  invalidateCashFlowCache,
} from "@/services/database/records/shared/cache";

/** El responsable de la transacción exterior invalida las vistas después del commit. */
export async function runPaymentMutation<T>(work: () => Promise<T>): Promise<T> {
  if (inFinanceTransaction()) return work();
  const result = await financeTransaction(work);
  invalidateFeeCalculatorCache();
  invalidateDashboardCache();
  invalidateCashFlowCache();
  invalidatePremiumCache();
  return result;
}
