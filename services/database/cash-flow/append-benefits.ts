import "server-only";
import type { FundraisingBenefitApplication } from "@/types/fundraising";
import { FinanceStore } from "@/services/database/finance-store";

/** El historial es acumulativo. Las anulaciones se agregan como eventos nuevos. */
export async function appendFundraisingEvents(events: FundraisingBenefitApplication[]) {
  const store = new FinanceStore();
  for (const event of events) await store.save("benefits", event);
}
