import "server-only";
import { type IDataService } from "@/services/IDataService";
import { type AuditActor } from "@/types/premium";
import {
  manualNotificationSchema,
  renderNotificationTemplate,
} from "@/lib/manual-notification-template";
import { sendAccountNotifications } from "@/lib/notifications/account-inbox";
import { logServerError } from "@/lib/log-server-error";
export { sendAccountNotifications } from "@/lib/notifications/account-inbox";

export async function sendManualNotifications(
  input: unknown,
  dataService: IDataService,
  actor: AuditActor,
) {
  const parsed = manualNotificationSchema.parse(input);
  const accounts = await dataService.getAccountUsers();
  const byId = new Map(accounts.map((user) => [user.userId, user]));
  const userIds = [...new Set(parsed.userIds)];
  if (userIds.some((id) => !byId.has(id))) {
    throw new Error(
      "Uno de los usuarios ya no está disponible. Actualizá la página y revisá los destinatarios.",
    );
  }
  const recipients = userIds.map((id) => {
    const user = byId.get(id)!;
    return {
      referenceId: `manual:${parsed.requestId}:${id}`,
      title: renderNotificationTemplate(parsed.title, user),
      message: renderNotificationTemplate(parsed.message, user),
      targetRole: user.role,
      targetUserId: user.userId,
      recipientUserId: user.userId,
      recipientPlayerId: user.playerId,
      recipientName: user.name || user.username,
      notificationKind: "other",
      url: "/",
    } as const;
  });
  const result = await sendAccountNotifications(dataService, recipients);
  await dataService
    .recordAuditEvent({
      actor,
      action: "notification.created",
      entityType: "notification",
      entityId: parsed.requestId,
      summary: `Aviso personalizado creado para ${result.created} usuarios.`,
      metadata: { recipients: result.created, title: parsed.title },
    })
    .catch((error) => logServerError("notification.audit_failed", error));
  return result;
}
