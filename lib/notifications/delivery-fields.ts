import type { deliverPush } from "@/lib/notifications/deliver-push";

/** Los recordatorios deportivos sólo informan un error cuando fallaron todos los dispositivos. */
export function deliveryFields(result: Awaited<ReturnType<typeof deliverPush>>) {
  return {
    deliveryStatus: result.status,
    deliveryAttempts: result.attempts,
    deliveryError:
      result.status === "no_subscription"
        ? "Sin dispositivo push activo."
        : result.status === "failed"
          ? getDeliveryErrorMessage(result.lastError)
          : undefined,
  };
}
export function getDeliveryErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "No se pudo enviar a ningun dispositivo.";
}
