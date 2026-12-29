import "server-only";
import { readFundraisingLedger } from "@/services/database/cash-flow/read-ledger";
import { appendFundraisingEvents } from "@/services/database/cash-flow/append-benefits";
import { createId } from "@/services/database/records/shared/id";

export async function deleteFundraisingBenefit(applicationId: string): Promise<void> {
  const ledger = await readFundraisingLedger();
  const original = ledger.applications.find(
    (application) => application.id === applicationId,
  );
  if (!original) return;
  await appendFundraisingEvents([
    {
      ...original,
      id: createId("benefit-reversal"),
      reversalOf: original.id,
      createdAt: new Date().toISOString(),
    },
  ]);
}
