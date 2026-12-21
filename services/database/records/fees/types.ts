import type { buildFundraisingLedger } from "@/lib/fundraising";
import type { AccountProfile } from "@/types/account";
import type { CashFlowTransactionRecord } from "@/types/dashboard";

export type FeeStatus = "paid" | "pending" | "overdue";

export interface FeeRecord {
  id: string;
  playerId: string;
  period: string;
  amount: number;
  status: FeeStatus;
  dueDate?: string;
  paidAt?: string;
}

export interface FeeCalculatorRows {
  costsRows: unknown[][];
  actualsRows: unknown[][];
  playerStatusRows: unknown[][];
  refundPolicyRows: unknown[][];
  matchRows: unknown[][];
  expenseRows: unknown[][];
}

export interface FinanceCalculationInputs {
  playersRows: unknown[][];
  financialRows: FeeCalculatorRows;
  ledger: ReturnType<typeof buildFundraisingLedger>;
  fees: FeeRecord[];
  account?: Pick<AccountProfile, "userId" | "username" | "playerId">;
  transactions?: CashFlowTransactionRecord[];
}
