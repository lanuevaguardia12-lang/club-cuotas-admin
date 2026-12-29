import "server-only";
import type { FeeCalculatorCost } from "@/types/fee-calculator";
import { readFundraisingLedger } from "@/services/database/cash-flow/read-ledger";
import { reconcileCostBenefits } from "@/services/database/cash-flow/reconcile-benefits";
import { mapRowsToPlayers } from "@/services/database/players/parse-player-rows";
import { readPlayerDirectoryRows } from "@/services/database/players/read-directory-rows";
import { FinanceStore } from "@/services/database/finance-store";
import { appendFundraisingEvents } from "@/services/database/cash-flow/append-benefits";

/** Guarda el costo y sus ajustes de beneficios dentro de la misma transacción. */
export async function updateCostAndBenefits(cost: FeeCalculatorCost) {
  const ledger = await readFundraisingLedger();
  const linked = ledger.applications.filter(
    (application) => application.costId === cost.id,
  );
  const events = linked.length
    ? reconcileCostBenefits(
        cost,
        mapRowsToPlayers(await readPlayerDirectoryRows()),
        linked,
      )
    : [];
  await new FinanceStore().save("costs", cost);
  await appendFundraisingEvents(events);
}
