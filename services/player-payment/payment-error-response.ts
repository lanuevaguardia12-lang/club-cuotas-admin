import { logServerError } from "@/lib/log-server-error";

/** Sólo comunica errores previstos sin divulgar datos del servicio o del comprobante. */
export function paymentErrorResponse(error: unknown) {
  const safe =
    error instanceof Error &&
    [
      "Cargá un",
      "El recibo de efectivo",
      "Los comprobantes deben",
      "La suma de los dos",
      "El importe no coincide",
      "No pudimos leer el importe",
      "El análisis tardó demasiado",
      "Este comprobante ya",
      "Las cuotas cambiaron",
      "El comprobante debe",
      "Esta solicitud de pago",
      "La carga de comprobantes",
      "No se pudo guardar el comprobante",
    ].some((prefix) => error.message.startsWith(prefix));
  if (!safe) logServerError("player-payment.register_failed", error);
  return Response.json(
    {
      error: safe
        ? error.message
        : "No se pudo registrar el pago. Actualizá la pantalla e intentá nuevamente.",
    },
    { status: 400 },
  );
}
