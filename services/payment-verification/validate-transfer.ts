import { logServerError } from "@/lib/log-server-error";
import { readReceipt } from "@/services/payment-verification/read-receipt.mjs";
import { parseTransferAmount } from "@/services/payment-verification/parse-transfer-amount";

/** Read each receipt once and compare the combined amount with the selected fees. */
export async function validateTransfer(
  receipts: { bytes: Uint8Array; mimeType: string }[],
  totalCents: number,
) {
  let sum = 0;
  for (const [index, receipt] of receipts.entries()) {
    let amount = null;
    try {
      amount = parseTransferAmount(await readReceipt(receipt.bytes, receipt.mimeType));
    } catch (error) {
      logServerError("player-payment.receipt_read_failed", error);
      if (error instanceof Error && error.message === "OCR timeout")
        throw new Error(
          "El análisis tardó demasiado. Reintentá con los mismos comprobantes.",
        );
    }
    if (amount === null)
      throw new Error(
        `No pudimos leer el importe del comprobante ${index + 1}. Cargá una copia legible.`,
      );
    sum += amount;
  }
  if (!Number.isSafeInteger(sum))
    throw new Error("El importe no coincide con el monto de la cuota.");
  if (sum < totalCents)
    throw new Error(
      receipts.length === 1
        ? "El importe no coincide con el monto de la cuota. Podés agregar un segundo comprobante."
        : "La suma de los dos comprobantes no alcanza el monto de las cuotas seleccionadas.",
    );
  return sum;
}
