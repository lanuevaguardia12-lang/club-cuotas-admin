import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { userToAuditActor } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth/session";
import { isWhatsAppBotNotification } from "@/lib/whatsapp-bot";
import { getDataService } from "@/services/data-service";
import { canUserSeeNotification } from "@/lib/notifications/inbox/visibility";
import { logServerError } from "@/lib/log-server-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const markReadSchema = z
  .object({
    markAll: z.boolean().optional(),
    notificationId: z.string().trim().min(1).optional(),
  })
  .refine((data) => data.markAll === true || Boolean(data.notificationId), {
    message: "Tenes que indicar notificationId o markAll.",
  });

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const notifications = (await getDataService().getNotifications())
    .filter((notification) => !isWhatsAppBotNotification(notification))
    .filter((notification) => notification.status !== "archived")
    .filter((notification) => canUserSeeNotification(notification, user))
    .slice(0, 50);

  return NextResponse.json({
    notifications,
    unreadCount: notifications.filter((notification) => notification.status === "unread")
      .length,
  });
}

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const parsed = markReadSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ message: "Payload invalido." }, { status: 400 });
  }

  const dataService = getDataService();
  const notifications = (await dataService.getNotifications()).filter(
    (notification) =>
      !isWhatsAppBotNotification(notification) && notification.status !== "archived",
  );
  if (parsed.data.markAll) {
    const unreadNotifications = notifications.filter(
      (candidate) =>
        candidate.status === "unread" && canUserSeeNotification(candidate, user),
    );

    await dataService.markNotificationsRead(
      unreadNotifications.map((notification) => notification.id),
    );
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "notification.read",
        entityType: "notification",
        entityId: "all-visible",
        summary: `${unreadNotifications.length} notificaciones marcadas como leidas desde la campana.`,
        metadata: {
          notificationIds: unreadNotifications
            .map((notification) => notification.id)
            .join(","),
          total: unreadNotifications.length,
        },
      })
      .catch((error) => logServerError("notification.audit_failed", error));

    return NextResponse.json({ marked: unreadNotifications.length, ok: true });
  }

  const notificationId = parsed.data.notificationId;
  const notification = notifications.find((candidate) => candidate.id === notificationId);

  if (!notification || !canUserSeeNotification(notification, user)) {
    return NextResponse.json({ message: "Notificacion no encontrada." }, { status: 404 });
  }

  await dataService.markNotificationRead(notification.id);
  await dataService
    .recordAuditEvent({
      actor: userToAuditActor(user),
      action: "notification.read",
      entityType: "notification",
      entityId: notification.id,
      summary: "Notificacion marcada como leida desde la campana.",
    })
    .catch((error) => logServerError("notification.audit_failed", error));

  return NextResponse.json({ ok: true });
}
