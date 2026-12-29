import "server-only";
import { FinanceStore } from "@/services/database/finance-store";
import type { FeeCalculatorCost, FeeCalculatorActual } from "@/types/fee-calculator";
import { MatchesStore } from "@/services/database/matches-store";
import {
  feeCalculatorCostHeaders,
  buildFeeCalculatorCostWritableRow,
} from "@/services/database/records/fees/cost-rows";
import {
  feeCalculatorActualHeaders,
  buildFeeCalculatorActualWritableRow,
} from "@/services/database/records/fees/actuals";
import {
  matchStorageHeaders,
  buildMatchStorageRow,
} from "@/services/database/matches/match-rows";

/** El informe del DT solo requiere costos, valores reales y partidos. */
export async function readCoachRows() {
  const store = new FinanceStore();
  const [costs, actuals, matches] = await Promise.all([
    store.list<FeeCalculatorCost>("costs"),
    store.list<FeeCalculatorActual>("actuals"),
    new MatchesStore().list(),
  ]);
  return {
    costsRows: [
      feeCalculatorCostHeaders,
      ...costs.map((cost) =>
        buildFeeCalculatorCostWritableRow(feeCalculatorCostHeaders, cost),
      ),
    ],
    actualsRows: [
      feeCalculatorActualHeaders,
      ...actuals.map((actual) =>
        buildFeeCalculatorActualWritableRow(feeCalculatorActualHeaders, actual),
      ),
    ],
    matchRows: [matchStorageHeaders, ...matches.map(buildMatchStorageRow)],
  };
}
