import type { PaymentReceiptsStore } from "@/services/database/payment-receipts-store";
import { cleanUncommittedFiles } from "@/services/storage/clean-uncommitted-receipts";
import { logServerError } from "@/lib/log-server-error";

/** Si falla la lectura de la base se conservan los archivos para evitar borrar un pago válido. */
export async function recoverPayment(
  receipts: PaymentReceiptsStore,
  id: string,
  attemptedPaths: string[],
) {
  if (!attemptedPaths.length) return null;
  try {
    const committed = await receipts.find(id);
    await cleanUncommittedFiles(attemptedPaths, committed);
    return committed;
  } catch (error) {
    logServerError("player-payment.recovery_failed", error);
    return null;
  }
}
