import "server-only";
import type { buildFundraisingLedger } from "@/lib/fundraising";
import { buildFeePeriods } from "@/services/database/fee-calculator/build-periods";
import {
  readFeeInputs,
  type FeeReaders,
} from "@/services/database/fee-calculator/read-inputs";

/** Incluye el desglose de los gastos variables que requiere la asignación de beneficios. */
export async function calculateFeePeriods(
  readers: FeeReaders,
  periods: string[],
  cachedAt: string,
  providedLedger?: ReturnType<typeof buildFundraisingLedger>,
) {
  return buildFeePeriods(periods, cachedAt, await readFeeInputs(readers, providedLedger));
}
