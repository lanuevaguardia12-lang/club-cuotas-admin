import { prepareReceipts } from "@/services/payment-verification/prepare-receipts";
import { validateTransfer } from "@/services/payment-verification/validate-transfer";
import {
  assertReceiptReplay,
  RECEIPT_BUCKET,
  selectPaymentQuotas,
} from "@/lib/player-payment";
import { getDataService } from "@/services/data-service";
import { PaymentReceiptsStore } from "@/services/database/payment-receipts-store";
import { cleanUncommittedFiles } from "@/services/storage/clean-uncommitted-receipts";
import { type AuthUser } from "@/types/auth";
import { type PaymentPayload } from "@/lib/player-payment/schema";
import { recoverPayment } from "@/services/player-payment/recover-payment";
import { uploadPaymentReceipts } from "@/services/storage/upload-payment-receipts";

/** Verifica antes de subir. Ante una respuesta incierta consulta qué archivos se confirmaron. */
export async function processPayment(
  user: AuthUser,
  payload: PaymentPayload,
  form: FormData,
) {
  const { id, expectedQuotas, paymentMethod } = payload;
  const files = await prepareReceipts(form, paymentMethod);
  const replay = {
    expectedQuotas,
    sha256: files[0].sha256,
    secondSha256: files[1]?.sha256,
  };
  const receipts = new PaymentReceiptsStore();
  const existing = await receipts.find(id);
  if (existing) {
    assertReceiptReplay(existing, user.id, replay);
    return existing;
  }
  const dataService = getDataService();
  const debt = await dataService.getPlayerPaymentData(user);
  const { total } = selectPaymentQuotas(debt, expectedQuotas);
  const transferAmountCents =
    paymentMethod === "transferencia" ? await validateTransfer(files, total) : undefined;
  const attemptedPaths: string[] = [];
  try {
    const uploaded = await uploadPaymentReceipts(files, debt.playerId, attemptedPaths);
    const record = await dataService.registerPlayerPayment(user, {
      id,
      expectedQuotas,
      receipt: {
        paymentMethod,
        transferAmountCents,
        bucket: RECEIPT_BUCKET,
        ...uploaded[0],
        secondReceipt: uploaded[1],
      },
    });
    await cleanUncommittedFiles(attemptedPaths, record);
    return record;
  } catch (error) {
    const committed = await recoverPayment(receipts, id, attemptedPaths);
    if (!committed) throw error;
    assertReceiptReplay(committed, user.id, replay);
    return committed;
  }
}
