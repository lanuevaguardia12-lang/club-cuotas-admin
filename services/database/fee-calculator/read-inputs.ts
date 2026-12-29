import "server-only";
import type { FeeCalculatorRows } from "@/services/database/records/fees/types";
import type { buildFundraisingLedger } from "@/lib/fundraising";
/** Las lecturas se comparten dentro de un cálculo, nunca entre solicitudes. */
export interface FeeReaders {
  players(): Promise<unknown[][]>;
  rows(): Promise<FeeCalculatorRows>;
  ledger(): Promise<ReturnType<typeof buildFundraisingLedger>>;
}

export async function readFeeInputs(
  readers: FeeReaders,
  providedLedger?: ReturnType<typeof buildFundraisingLedger>,
) {
  const [financialRows, playersRows, ledger] = await Promise.all([
    readers.rows(),
    readers.players(),
    providedLedger ?? readers.ledger(),
  ]);
  return { financialRows, playersRows, ledger };
}
