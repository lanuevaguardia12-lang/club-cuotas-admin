import { FinanceStore } from "@/services/database/finance-store";
import { type UpdatePlayerFeeStatusInput } from "@/types/dashboard";
import { type PaymentRecord, type UpsertPaymentRecordInput } from "@/types/premium";
import {
  paymentHeaders,
  mapRowsToPaymentRecords,
  buildPaymentWritableRow,
} from "@/services/database/records/payments/rows";

/** Conserva la identidad del pago externo y actualiza la cuota sólo al confirmarse. */
export async function saveProviderPayment(
  input: UpsertPaymentRecordInput,
  updateStatus: (fee: UpdatePlayerFeeStatusInput) => Promise<void>,
) {
  const store = new FinanceStore();
  const now = new Date().toISOString();
  const existing = (await store.list<PaymentRecord>("payments")).find(
    (p) => p.provider === input.provider && p.externalId === input.externalId,
  );
  const payment = mapRowsToPaymentRecords([
    paymentHeaders,
    buildPaymentWritableRow(paymentHeaders, input, now),
  ])[0];
  await store.save("payments", {
    ...payment,
    id: existing?.id || payment.id,
    createdAt: existing?.createdAt || payment.createdAt,
  });
  if (
    (input.status === "approved" || input.status === "paid") &&
    input.playerId &&
    input.period
  )
    await updateStatus({
      playerId: input.playerId,
      period: input.period,
      status: "paid",
    });
}
