import { logServerError } from "@/lib/log-server-error";
import { removePaymentReceipt } from "@/services/storage/payment-receipts";
import type { PaymentReceiptRecord } from "@/types/player-payment";

/** Clean up this request's uploads after checking which files the payment owns. */
export async function cleanUncommittedFiles(
  paths: string[],
  record: PaymentReceiptRecord | null,
) {
  for (const path of paths) {
    if (path === record?.objectPath || path === record?.secondReceipt?.objectPath)
      continue;
    try {
      await removePaymentReceipt(path);
    } catch (error) {
      logServerError("player-payment.receipt_cleanup_failed", error);
    }
  }
}
