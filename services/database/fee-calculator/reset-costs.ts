import "server-only";
import { FinanceStore } from "@/services/database/finance-store";
import { readFundraisingLedger } from "@/services/database/cash-flow/read-ledger";

export async function resetFeeCalculatorCosts(): Promise<void> {
  await assertNoCostBenefitsBeforeReset();

  await new FinanceStore().replace("costs", []);
  await new FinanceStore().replace("actuals", []);
}

async function assertNoCostBenefitsBeforeReset() {
  if ((await readFundraisingLedger()).applications.some((item) => item.costId)) {
    throw new Error(
      "Hay costos con beneficios aplicados. Eliminá sus beneficios o borrá esos costos individualmente antes de limpiar el calculador.",
    );
  }
}
