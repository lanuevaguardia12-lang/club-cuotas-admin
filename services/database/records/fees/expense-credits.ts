import "server-only";
import type { PlayerExpenseCredit } from "@/types/fee-calculator";
import { rowsToRecords, pick } from "@/services/database/record-fields";
import { parseMoney } from "@/services/database/record-money";
import {
  parseClubDateTime,
  getPeriodFromDate,
} from "@/services/database/records/shared/dates";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";

export const HISTORICAL_EXPENSES_TITLE = "Gastos nueva guardia";

export function mapClubExpenseRowsToPlayerCredits(
  rows: unknown[][],
): PlayerExpenseCredit[] {
  return rowsToRecords(rows)
    .map((record) => {
      const playerName = pick(record, [
        "pagado_por",
        "jugador",
        "nombre",
        "player",
        "paid_by",
      ]);
      const amount = Math.abs(
        parseMoney(pick(record, ["monto", "importe", "amount", "valor"])),
      );
      const date = parseClubDateTime(pick(record, ["fecha", "date", "dia"]));

      if (!playerName || amount === 0 || !date) {
        return null;
      }

      return {
        playerName,
        amount,
        period: getPeriodFromDate(date) ?? getCurrentPeriod(),
      };
    })
    .filter(
      (
        credit,
      ): credit is PlayerExpenseCredit & {
        period: string;
      } => Boolean(credit),
    );
}
