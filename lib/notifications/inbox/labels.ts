import { type NotificationType, type AppNotification } from "@/types/premium";
import { type AuthUser } from "@/types/auth";
import { roleLabels } from "@/lib/auth/roles";

export function getNotificationToneClass(type: NotificationType) {
  const classes: Record<NotificationType, string> = {
    danger: "bg-destructive/10 text-destructive",
    info: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    warning: "bg-[#f4ce0f]/20 text-[#8a7200] dark:text-[#f4ce0f]",
  };

  return classes[type];
}

export function getNotificationStatusLabel(status: AppNotification["status"]) {
  if (status === "unread") {
    return "Nueva";
  }

  if (status === "archived") {
    return "Archivada";
  }

  return "Leída";
}

export function getNotificationAudienceLabel(
  notification: AppNotification,
  user: AuthUser,
) {
  if (notification.targetUserId && notification.targetUserId === user.id) {
    return "Directa";
  }

  if (
    notification.targetPlayerId &&
    user.playerId &&
    notification.targetPlayerId === user.playerId
  ) {
    return "Jugador";
  }

  if (notification.targetRole === "all") {
    return "Club";
  }

  return roleLabels[notification.targetRole];
}
