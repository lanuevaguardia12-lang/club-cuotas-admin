import "server-only";
import { sendPushNotification, type WebPushPayload } from "@/lib/push";
import type { IDataService } from "@/services/IDataService";
import type { PushSubscriptionRecord } from "@/types/premium";
import { logServerError } from "@/lib/log-server-error";

/** Cuenta por dispositivo. Una entrega parcial sigue siendo exitosa para el destinatario. */
export async function deliverPush(
  service: Pick<IDataService, "deletePushSubscription">,
  devices: PushSubscriptionRecord[],
  payload: WebPushPayload,
) {
  let sent = 0,
    failed = 0;
  let lastError: unknown;
  const attempted = new Set<string>();
  for (const device of devices) {
    if (device.active === false || attempted.has(device.endpoint)) continue;
    attempted.add(device.endpoint);
    try {
      await sendPushNotification(device, payload);
      sent++;
    } catch (error) {
      failed++;
      lastError = error;
      const code =
        error && typeof error === "object" && "statusCode" in error
          ? Number(error.statusCode)
          : undefined;
      if (code === 404 || code === 410) {
        await service
          .deletePushSubscription(device.endpoint, device.userId)
          .catch((cause) => logServerError("notification.cleanup_failed", cause));
      }
    }
  }
  const status: "sent" | "failed" | "no_subscription" = sent
    ? "sent"
    : failed
      ? "failed"
      : "no_subscription";
  return { sent, failed, status, attempts: attempted.size, lastError };
}
