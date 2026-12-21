import "server-only";
import { logServerError } from "@/lib/log-server-error";
import type { IDataService } from "@/services/IDataService";
import type { CreateNotificationInput } from "@/types/premium";
import type { AuthRole } from "@/types/auth";

type Delivery = Pick<
  CreateNotificationInput,
  | "title"
  | "message"
  | "matchId"
  | "matchLabel"
  | "url"
  | "recipientName"
  | "recipientPlayerId"
  | "deliveryError"
> & {
  notificationKind: "mvp" | "birthday" | "match-registration" | "upcoming-match";
  recipientUserId: string;
  referenceId: string;
  deliveryStatus: "sent" | "no_subscription" | "failed";
  deliveryAttempts: number;
};

/** El aviso entregado va a la campana. Los intentos fallidos se archivan para administración. */
export async function recordDelivery(
  service: IDataService,
  alreadyRecorded: Set<string>,
  recordedThisRun: Set<string>,
  role: AuthRole,
  notice: Delivery,
) {
  const { deliveryStatus, referenceId, notificationKind } = notice;
  const sent = deliveryStatus === "sent";
  if (recordedThisRun.has(referenceId) || (!sent && alreadyRecorded.has(referenceId)))
    return "skipped";
  const input: CreateNotificationInput = {
    ...notice,
    type:
      deliveryStatus === "failed"
        ? "danger"
        : !sent
          ? "warning"
          : notificationKind === "birthday"
            ? "success"
            : "info",
    status: sent ? "unread" : "archived",
    targetRole: sent ? role : "admin",
    targetUserId: sent ? notice.recipientUserId : undefined,
    targetPlayerId: sent ? notice.recipientPlayerId : undefined,
  };
  try {
    const save = () => service.createNotification(input);
    if (notificationKind === "mvp") await createMvpNotificationRecordWithRetry(save);
    else await save();
    alreadyRecorded.add(referenceId);
    recordedThisRun.add(referenceId);
    return "created";
  } catch (error) {
    logServerError("notification.record_failed", error);
    return "failed";
  }
}

/** Sólo se reintenta la escritura del registro, nunca el envío push. */
async function createMvpNotificationRecordWithRetry(createRecord: () => Promise<void>) {
  const retryDelaysMs = [250, 750, 1500];
  let lastError: unknown;

  for (const delayMs of [0, ...retryDelaysMs]) {
    if (delayMs > 0) {
      await wait(delayMs);
    }

    try {
      await createRecord();
      return;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
