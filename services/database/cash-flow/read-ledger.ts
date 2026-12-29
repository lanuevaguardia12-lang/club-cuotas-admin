import "server-only";
import { FinanceStore } from "@/services/database/finance-store";
import type { FundraisingBenefitApplication } from "@/types/fundraising";
import { buildFundraisingLedger } from "@/lib/fundraising";
import type { CashFlowTransactionRecord } from "@/types/dashboard";

export async function readFundraisingBenefits() {
  return new FinanceStore().list<FundraisingBenefitApplication>("benefits");
}

export async function readFundraisingLedger() {
  const [transactions, applications] = await Promise.all([
    readCashFlowTransactions(),
    readFundraisingBenefits(),
  ]);
  return buildFundraisingLedger(transactions, applications);
}

export async function readCashFlowTransactions() {
  return (await new FinanceStore().list<CashFlowTransactionRecord>("cash_flow")).filter(
    (row) => row.active !== false && row.amount !== 0,
  );
}
