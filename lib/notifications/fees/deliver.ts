import "server-only";
import { isPushConfigured, type WebPushPayload } from "@/lib/push";
import { deliverPush } from "@/lib/notifications/deliver-push";
import { getDeliveryErrorMessage } from "@/lib/notifications/delivery-fields";
import type { IDataService } from "@/services/IDataService";
import type { PushSubscriptionRecord } from "@/types/premium";

/** Las cuotas mantienen el aviso de campana incluso cuando no hay push configurado. */
export async function deliverFee(
  service: IDataService,
  devices: PushSubscriptionRecord[],
  payload: WebPushPayload,
) {
  const result = await deliverPush(
    service,
    devices.length && isPushConfigured() ? devices : [],
    payload,
  );
  return {
    ...result,
    deliveryStatus: result.status,
    deliveryError:
      result.status === "no_subscription"
        ? "Sin dispositivo push activo."
        : result.failed
          ? getDeliveryErrorMessage(result.lastError)
          : undefined,
  };
}
