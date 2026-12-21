import { PaymentReceiptsStore } from "@/services/database/payment-receipts-store";
import {
  currentPaymentDate,
  playerPaymentSchema,
  paymentReceiptSchema,
  selectPaymentQuotas,
  assertReceiptReplay,
} from "@/lib/player-payment";
import {
  type PlayerPaymentData,
  type PaymentReceiptRecord,
  type RegisterPlayerPaymentInput,
} from "@/types/player-payment";
import { FinanceStore } from "@/services/database/finance-store";
import { type AuthUser } from "@/types/auth";
import type { FeeRecord } from "@/services/database/records/fees/types";
import { createId } from "@/services/database/records/shared/id";
import { runPaymentMutation } from "@/services/database/player-payment/payment-transaction";

/** Vuelve a consultar la deuda dentro de la misma transacción que guarda recibo y cuotas. */
export async function registerPayment(
  user: AuthUser,
  input: RegisterPlayerPaymentInput,
  readDebt: () => Promise<PlayerPaymentData>,
): Promise<PaymentReceiptRecord> {
  if (user.role !== "player") throw new Error("No autorizado.");
  const parsed = playerPaymentSchema.parse(input);
  const receipt = paymentReceiptSchema.parse(input.receipt);
  return runPaymentMutation(async () => {
    const store = new PaymentReceiptsStore();
    const existing = await store.find(parsed.id);
    if (existing) {
      assertReceiptReplay(existing, user.id, {
        expectedQuotas: parsed.expectedQuotas,
        sha256: receipt.sha256,
        secondSha256: receipt.secondReceipt?.sha256,
      });
      return existing;
    }
    const data = await readDebt();
    const { selected, total } = selectPaymentQuotas(data, parsed.expectedQuotas);
    const record: PaymentReceiptRecord = {
      id: parsed.id,
      userId: user.id,
      playerId: data.playerId,
      playerName: data.playerName,
      totalCents: total,
      createdAt: new Date().toISOString(),
      ...receipt,
      quotas: selected,
    };
    await store.insert(record);
    const finance = new FinanceStore();
    const paidAt = currentPaymentDate();
    const fees = await finance.list<FeeRecord>("fees");
    for (const quota of selected) {
      const existing = fees.find(
        (f) => f.playerId === data.playerId && f.period === quota.period,
      );
      await finance.save("fees", {
        ...existing,
        id: existing?.id || createId("fee"),
        playerId: data.playerId,
        period: quota.period,
        amount: quota.amountCents / 100,
        status: "paid",
        paidAt,
      });
    }
    return record;
  });
}
