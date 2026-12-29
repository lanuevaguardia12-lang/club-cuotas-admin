import "server-only";
import type { UpsertCashFlowTransactionInput } from "@/types/dashboard";
import {
  saveTransaction,
  deactivateTransaction,
} from "@/services/database/cash-flow/mutations";
import { readFundraisingBenefits } from "@/services/database/cash-flow/read-ledger";
import { readPlayerDirectoryRows } from "@/services/database/players/read-directory-rows";

export async function upsertCashFlowTransaction(
  input: UpsertCashFlowTransactionInput,
): Promise<void> {
  await saveTransaction(input, readFundraisingBenefits, readPlayerDirectoryRows);
}
export async function deleteCashFlowTransaction(transactionId: string): Promise<void> {
  await deactivateTransaction(transactionId, readFundraisingBenefits);
}
