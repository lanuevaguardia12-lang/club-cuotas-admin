import "server-only";
import type { FeeCalculatorRows } from "@/services/database/records/fees/types";
import { FinanceStore } from "@/services/database/finance-store";
import { readCoachRows } from "@/services/database/fee-calculator/read-coach-rows";
import type {
  FeeCalculatorPlayerStatusRecord,
  FeeRefundPolicyRule,
} from "@/types/fee-calculator";
import { HISTORICAL_EXPENSES_TITLE } from "@/services/database/records/fees/expense-credits";
import { logServerError } from "@/lib/log-server-error";
import { PlayerExpenseStore } from "@/services/database/player-expense-store";
import {
  feeCalculatorPlayerStatusHeaders,
  buildFeeCalculatorPlayerStatusWritableRow,
} from "@/services/database/records/fees/player-status";
import { feeRefundPolicyHeaders } from "@/services/database/records/fees/refund-policy";
import { buildExpenseRows } from "@/services/database/fee-calculator/build-expense-rows";

export async function readFeeCalculatorRows(): Promise<FeeCalculatorRows> {
  const store = new FinanceStore();
  const [base, playerStatuses, refundPolicy, historicExpenseRows, expenses] =
    await Promise.all([
      readCoachRows(),
      store.list<FeeCalculatorPlayerStatusRecord>("player_statuses"),
      store.list<FeeRefundPolicyRule>("refund_policy"),
      store.source(HISTORICAL_EXPENSES_TITLE).catch((error) => {
        logServerError("fee.historic_expenses_failed", error);
        return [];
      }),
      new PlayerExpenseStore().list(),
    ]);
  return {
    ...base,
    playerStatusRows: [
      feeCalculatorPlayerStatusHeaders,
      ...playerStatuses.map((status) =>
        buildFeeCalculatorPlayerStatusWritableRow(
          feeCalculatorPlayerStatusHeaders,
          status,
        ),
      ),
    ],
    refundPolicyRows: [
      feeRefundPolicyHeaders,
      ...refundPolicy.map((rule) => [
        rule.fromPercent,
        rule.toPercent,
        rule.refundPercent,
      ]),
    ],
    expenseRows: buildExpenseRows(historicExpenseRows, expenses),
  };
}
