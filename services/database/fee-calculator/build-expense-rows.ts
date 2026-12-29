import "server-only";
import type { PlayerQuotaExpense } from "@/types/player-expenses";
import { mapClubExpenseRowsToPlayerCredits } from "@/services/database/records/fees/expense-credits";

/** Une los créditos históricos y los gastos cargados en la app usando las mismas columnas. */
export function buildExpenseRows(
  historicExpenseRows: unknown[][],
  expenses: Pick<PlayerQuotaExpense, "playerName" | "amount" | "date">[],
): unknown[][] {
  const historicCredits = mapClubExpenseRowsToPlayerCredits(historicExpenseRows);
  return [
    ["pagado_por", "monto", "fecha"],
    ...historicCredits.map((credit) => [
      credit.playerName,
      credit.amount,
      `${credit.period}-01`,
    ]),
    ...expenses.map((expense) => [expense.playerName, expense.amount, expense.date]),
  ];
}
