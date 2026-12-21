import {
  type PaymentMethod,
  type PayableQuota,
  type PaymentConfirmation,
} from "@/types/player-payment";
import { createCashReceipt } from "@/lib/player-payment/create-cash-receipt";

/** Envía el mismo identificador en reintentos y limita la espera del navegador. */
export async function submitPayment({
  id,
  playerName,
  quotas,
  total,
  paymentMethod,
  files,
}: {
  id: string;
  playerName: string;
  quotas: PayableQuota[];
  total: number;
  paymentMethod: PaymentMethod;
  files: File[];
}): Promise<PaymentConfirmation> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 130_000);
  try {
    const form = new FormData();
    form.set("payload", JSON.stringify({ id, expectedQuotas: quotas, paymentMethod }));
    const attachments =
      paymentMethod === "efectivo"
        ? [await createCashReceipt(playerName, quotas, total)]
        : files;
    for (const receipt of attachments) form.append("receipt", receipt);
    const response = await fetch("/api/player-payments", {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
    if (response.status === 504)
      throw new Error(
        "La verificación tardó demasiado. Reintentá con los mismos comprobantes.",
      );
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "No se pudo registrar el pago.");
    return result;
  } catch (error) {
    if (controller.signal.aborted)
      throw new Error(
        "Se agotó el tiempo de espera. Reintentá con los mismos comprobantes.",
      );
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
