import { currentPaymentDate } from "@/lib/player-payment";
import type {
  FeeRecord,
  FinanceCalculationInputs,
} from "@/services/database/records/fees/types";
import { addMonthsToPeriod } from "@/lib/cash-flow/periods";
import { prepareFeePeriods } from "@/services/database/fee-calculator/build-periods";

/** Comparte el calendario entre deuda e historial y calcula sólo los meses solicitados. */
export function preparePlayerPeriods(inputs: FinanceCalculationInputs, playerId: string) {
  const { fees } = inputs;
  const { calculate, costRecords } = prepareFeePeriods(inputs, new Date().toISOString());
  const current = currentPaymentDate().slice(0, 7);
  const playerFees = new Map<string, FeeRecord>();
  for (const fee of fees) {
    if (fee.playerId === playerId && !playerFees.has(fee.period))
      playerFees.set(fee.period, fee);
  }
  const starts = [...costRecords.map((cost) => cost.startPeriod), ...playerFees.keys()]
    .filter((period) => /^\d{4}-\d{2}$/.test(period) && period <= current)
    .sort();
  const periods: string[] = [];
  if (starts[0]) {
    let period = starts[0];
    while (period <= current) {
      periods.push(period);
      period = addMonthsToPeriod(period, 1);
    }
  }
  return { periods, playerFees, calculate };
}
