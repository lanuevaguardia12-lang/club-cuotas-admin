import { buildPlayerDirectoryRows } from "@/services/database/players/player-rows";
import { PaymentQuoteStore } from "@/services/database/payment-quote-store";
import { buildFundraisingLedger } from "@/lib/fundraising";
import { type AuthUser } from "@/types/auth";
import type { FinanceCalculationInputs } from "@/services/database/records/fees/types";
import {
  HISTORICAL_EXPENSES_TITLE,
  mapClubExpenseRowsToPlayerCredits,
} from "@/services/database/records/fees/expense-credits";
import { mapRowsToCashFlowTransactions } from "@/services/database/records/cash-flow/parse-rows";
import { financeCodec } from "@/services/database/records/finance-codec";
import {
  matchStorageHeaders,
  buildMatchStorageRow,
} from "@/services/database/matches/match-rows";

/** Lee los datos del cálculo en una única consulta, sin reutilizar deuda entre solicitudes. */
export async function readFinanceCalculationInputs(
  user?: Pick<AuthUser, "id" | "username">,
): Promise<FinanceCalculationInputs> {
  const snapshot = await new PaymentQuoteStore().read(
    HISTORICAL_EXPENSES_TITLE,
    user?.id ?? "",
    user?.username ?? "",
  );
  const financeRows = (
    kind: "costs" | "actuals" | "player_statuses" | "refund_policy" | "cash_flow",
  ): unknown[][] => {
    const codec = financeCodec[kind];
    return [
      codec.headers,
      ...snapshot[kind].map((r) => codec.row(codec.headers, r as never)),
    ];
  };
  const transactions = mapRowsToCashFlowTransactions(financeRows("cash_flow"));
  const historicCredits = mapClubExpenseRowsToPlayerCredits(snapshot.expenses);
  const expenseRows: unknown[][] = [
    ["pagado_por", "monto", "fecha"],
    ...historicCredits.map((credit) => [
      credit.playerName,
      credit.amount,
      `${credit.period}-01`,
    ]),
    ...snapshot.player_expenses.map((expense) => [
      expense.playerName,
      expense.amount,
      expense.date,
    ]),
  ];
  return {
    playersRows: buildPlayerDirectoryRows(snapshot.players),
    account: user
      ? snapshot.accounts.find(
          (profile) =>
            profile.userId === user.id ||
            profile.username.toLowerCase() === user.username.toLowerCase(),
        )
      : undefined,
    fees: snapshot.fees,
    financialRows: {
      costsRows: financeRows("costs"),
      actualsRows: financeRows("actuals"),
      playerStatusRows: financeRows("player_statuses"),
      refundPolicyRows: financeRows("refund_policy"),
      matchRows: [matchStorageHeaders, ...snapshot.matches.map(buildMatchStorageRow)],
      expenseRows,
    },
    transactions,
    ledger: buildFundraisingLedger(transactions, snapshot.benefits),
  };
}
