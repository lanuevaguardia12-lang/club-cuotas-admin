import "server-only";
import {
  type CreateNotificationInput,
  type NotificationDeliveryUpdate,
} from "@/types/premium";
import { type IDataService } from "@/services/IDataService";
import { groupSubscriptionsByUser } from "@/lib/notifications/subscriptions";
import { isPushConfigured } from "@/lib/push";
import { deliverPush } from "@/lib/notifications/deliver-push";
import { logServerError } from "@/lib/log-server-error";

type AccountNotice = CreateNotificationInput & {
  referenceId: string;
  targetUserId: string;
  url: string;
};

export async function sendAccountNotifications(
  dataService: IDataService,
  recipients: AccountNotice[],
  withCreationLock?: (create: () => Promise<AccountNotice[]>) => Promise<AccountNotice[]>,
) {
  const subscriptions = await dataService.getPushSubscriptions();
  const devicesByUser = groupSubscriptionsByUser(subscriptions);

  async function createInbox() {
    const notifications = await dataService.getNotifications({ fresh: true });
    const existing = new Set(
      notifications.map((notification) => notification.referenceId),
    );
    const fresh = recipients.filter((item) => !existing.has(item.referenceId));
    // Store the inbox before attempting push. A retry skips notices already saved.
    await dataService.createNotifications(
      fresh.map((item) => ({ ...item, deliveryStatus: "created" })),
    );
    return fresh;
  }

  const fresh = await (withCreationLock ? withCreationLock(createInbox) : createInbox());
  const updates: NotificationDeliveryUpdate[] = [];
  const configured = isPushConfigured();
  // Bounded parallelism keeps large recipient lists within the request duration.
  for (let at = 0; at < fresh.length; at += 5) {
    await Promise.all(
      fresh.slice(at, at + 5).map(async (item) => {
        const devices = devicesByUser.get(item.targetUserId) ?? [];
        const { sent, attempts } = await deliverPush(
          dataService,
          configured ? devices : [],
          {
            title: item.title,
            body: item.message,
            tag: item.referenceId,
            url: item.url,
          },
        );
        updates.push({
          referenceId: item.referenceId,
          deliveryAttempts: attempts,
          deliveryStatus:
            sent > 0 ? "sent" : devices.length === 0 ? "no_subscription" : "failed",
          deliveryError:
            !configured && devices.length
              ? "Push no configurado; el aviso está disponible en la campana."
              : attempts > 0 && sent === 0
                ? "No se pudo entregar el push; el aviso está disponible en la campana."
                : undefined,
        });
      }),
    );
  }
  let deliveryTrackingFailed = false;
  await dataService.updateNotificationDeliveries(updates).catch((error) => {
    logServerError("notification.tracking_failed", error);
    deliveryTrackingFailed = true;
  });
  return {
    created: fresh.length,
    alreadyCreated: recipients.length - fresh.length,
    pushSent: updates.filter((update) => update.deliveryStatus === "sent").length,
    noDevice: updates.filter((update) => update.deliveryStatus === "no_subscription")
      .length,
    pushFailed: updates.filter((update) => update.deliveryStatus === "failed").length,
    deliveryTrackingFailed,
  };
}
