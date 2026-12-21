import "server-only";
import {
  feeCalculatorCostHeaders,
  mapRowsToFeeCalculatorCostRecords,
  buildFeeCalculatorCostWritableRow,
} from "@/services/database/records/fees/cost-rows";
import {
  feeCalculatorActualHeaders,
  mapRowsToFeeCalculatorActuals,
  buildFeeCalculatorActualWritableRow,
} from "@/services/database/records/fees/actuals";
import {
  feeCalculatorPlayerStatusHeaders,
  mapRowsToFeeCalculatorPlayerStatuses,
  buildFeeCalculatorPlayerStatusWritableRow,
} from "@/services/database/records/fees/player-status";
import {
  cashFlowHeaders,
  buildCashFlowWritableRow,
} from "@/services/database/records/cash-flow/write-row";
import { mapRowsToCashFlowTransactions } from "@/services/database/records/cash-flow/parse-rows";
import {
  canonicalFeeHeaders,
  mapRowsToFees,
} from "@/services/database/records/fees/parse-rows";
import type { FeeRecord } from "@/services/database/records/fees/types";
import {
  paymentHeaders,
  mapRowsToPaymentRecords,
  buildPaymentWritableRow,
} from "@/services/database/records/payments/rows";
import type { PaymentRecord } from "@/types/premium";
import {
  feeRefundPolicyHeaders,
  mapRowsToRefundPolicy,
} from "@/services/database/records/fees/refund-policy";
import type { FeeRefundPolicyRule } from "@/types/fee-calculator";

/** Conserva inactivos en la importación. Los reportes aplican sus propios filtros. */
export const financeCodec = {
  costs: {
    headers: feeCalculatorCostHeaders,
    parse: mapRowsToFeeCalculatorCostRecords,
    row: buildFeeCalculatorCostWritableRow,
  },
  actuals: {
    headers: feeCalculatorActualHeaders,
    parse: mapRowsToFeeCalculatorActuals,
    row: buildFeeCalculatorActualWritableRow,
  },
  player_statuses: {
    headers: feeCalculatorPlayerStatusHeaders,
    parse: mapRowsToFeeCalculatorPlayerStatuses,
    row: buildFeeCalculatorPlayerStatusWritableRow,
  },
  cash_flow: {
    headers: cashFlowHeaders,
    parse: (rows: unknown[][]) => mapRowsToCashFlowTransactions(rows, true),
    row: buildCashFlowWritableRow,
  },
  fees: {
    headers: canonicalFeeHeaders,
    parse: mapRowsToFees,
    row: (_headers: string[], fee: FeeRecord) => [
      fee.id,
      fee.playerId,
      fee.period,
      fee.amount,
      fee.status,
      fee.dueDate ?? "",
      fee.paidAt ?? "",
    ],
  },
  payments: {
    headers: paymentHeaders,
    parse: mapRowsToPaymentRecords,
    row: (headers: string[], payment: PaymentRecord) =>
      buildPaymentWritableRow(headers, payment, payment.updatedAt).map((value, index) =>
        headers[index] === "created_at" ? payment.createdAt : value,
      ),
  },
  refund_policy: {
    headers: feeRefundPolicyHeaders,
    parse: mapRowsToRefundPolicy,
    row: (_headers: string[], rule: FeeRefundPolicyRule) => [
      rule.fromPercent,
      rule.toPercent,
      rule.refundPercent,
    ],
  },
};
