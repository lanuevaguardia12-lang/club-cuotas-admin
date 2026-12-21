import { createHash, randomUUID } from "node:crypto";
import { uploadPaymentReceipt } from "@/services/storage/payment-receipts";
import { type ReceiptFile } from "@/types/player-payment";
import { type PreparedReceipt } from "@/services/payment-verification/prepare-receipts";

/** Registra cada ruta antes de subirla para recuperar también cargas interrumpidas. */
export async function uploadPaymentReceipts(
  files: PreparedReceipt[],
  playerId: string,
  attemptedPaths: string[],
) {
  const folder = createHash("sha256").update(playerId).digest("hex").slice(0, 32);
  const uploaded: ReceiptFile[] = [];
  for (const file of files) {
    const { bytes, extension, ...metadata } = file;
    const objectPath = `${folder}/${randomUUID()}.${extension}`;
    attemptedPaths.push(objectPath);
    await uploadPaymentReceipt(objectPath, bytes, metadata.mimeType);
    uploaded.push({ ...metadata, objectPath });
  }
  return uploaded;
}
