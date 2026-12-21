import { FinanceStore } from "@/services/database/finance-store";
import { createId } from "@/services/database/records/shared/id";
import { normalizeCashFlowTransactionInput } from "@/services/database/records/cash-flow/normalize-input";
import type {
  UpsertCashFlowTransactionInput,
  CashFlowTransactionRecord,
} from "@/types/dashboard";
import type { FundraisingBenefitApplication } from "@/types/fundraising";
import { allocateFundraising } from "@/services/database/cash-flow/allocate-fundraising";
import { assertTransactionEditable } from "@/services/database/cash-flow/transaction-guard";

type ReadBenefits = () => Promise<FundraisingBenefitApplication[]>;

export async function saveTransaction(
  input: UpsertCashFlowTransactionInput,
  readBenefits: ReadBenefits,
  readPlayers: () => Promise<unknown[][]>,
) {
  const store = new FinanceStore();
  const transaction = normalizeCashFlowTransactionInput(input);

  const records = await store.list<CashFlowTransactionRecord>("cash_flow");
  const existingTransaction = records.find((item) => item.id === transaction.id);

  await assertTransactionEditable(existingTransaction, "edit", readBenefits);
  if (transaction.incomeKind === "fundraising")
    await allocateFundraising(transaction, readPlayers);
  await store.save("cash_flow", {
    ...transaction,
    id: transaction.id || createId("cash-flow"),
    active: existingTransaction?.active ?? true,
    source: "manual",
    createdAt: existingTransaction?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}
export async function deactivateTransaction(
  transactionId: string,
  readBenefits: ReadBenefits,
) {
  const store = new FinanceStore();
  const records = await store.list<CashFlowTransactionRecord>("cash_flow");
  const source = records.find((item) => item.id === transactionId);

  await assertTransactionEditable(source, "delete", readBenefits);
  if (source)
    await store.save("cash_flow", {
      ...source,
      active: false,
      updatedAt: new Date().toISOString(),
    });
}
