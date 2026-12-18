import { type CashFlowTransaction } from "@/types/dashboard";

export function isPlayerPaidExpenseTransaction(
  transaction: Pick<CashFlowTransaction, "id">,
) {
  return transaction.id.startsWith("player-expense-");
}
