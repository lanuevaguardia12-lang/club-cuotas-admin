import "server-only";
import {
  readFeeInputs,
  type FeeReaders,
} from "@/services/database/fee-calculator/read-inputs";
import { FinanceStore } from "@/services/database/finance-store";
import type { FeeRecord } from "@/services/database/records/fees/types";
import type { DashboardRecords } from "@/services/database/records/dashboard/build-dashboard";
import { prepareFeePeriods } from "@/services/database/fee-calculator/build-periods";

/** Usa el mismo plantel para el tablero, las cuotas y el perfil de temporada. */
export async function readDashboardPeriods(
  readers: FeeReaders,
  periods: string[],
  cachedAt = new Date().toISOString(),
) {
  const [inputs, fees] = await Promise.all([
    readFeeInputs(readers),
    new FinanceStore().list<FeeRecord>("fees"),
  ]);
  const { players, calculate } = prepareFeePeriods(inputs, cachedAt);
  const records: DashboardRecords = {
    players,
    fees,
    message: "Datos financieros obtenidos desde Supabase.",
  };
  return { records, calculatorData: periods.map(calculate), ledger: inputs.ledger };
}
