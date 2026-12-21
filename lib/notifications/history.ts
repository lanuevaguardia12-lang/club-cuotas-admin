import "server-only";
import type { IDataService } from "@/services/IDataService";
import { logServerError } from "@/lib/log-server-error";

/** Con historial inaccesible no se puede descartar un envío anterior. El reenvío forzado es explícito. */
export async function loadNotificationHistory(
  service: IDataService,
  ignoreAlreadyNotified: boolean,
) {
  if (ignoreAlreadyNotified) return [];
  try {
    return await service.getNotifications({ fresh: true });
  } catch (error) {
    logServerError("notification.history_failed", error);
    throw new Error("No se pudo verificar el historial de notificaciones.");
  }
}
