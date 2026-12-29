import "server-only";
import {
  inFinanceTransaction,
  financeTransaction,
} from "@/services/database/finance-store";
import {
  invalidateFinanceViews,
  invalidatePremiumCache,
} from "@/services/database/records/shared/cache";

/** Solo la transacción exterior actualiza la caché, y únicamente después de confirmar la escritura. */
export async function runFinanceMutation<T>(work: () => Promise<T>): Promise<T> {
  if (inFinanceTransaction()) return work();
  const result = await financeTransaction(work);
  invalidateFinanceViews();
  invalidatePremiumCache();
  return result;
}
