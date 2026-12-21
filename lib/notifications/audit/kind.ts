import { type AppNotification } from "@/types/premium";
import { type NotificationAuditType } from "@/lib/notifications/manual/types";

export function getAuditTypeGroup(notification: AppNotification): NotificationAuditType {
  if (notification.referenceId?.startsWith("manual:")) return "manual";
  if (isNotificationKind(notification, "annual-mvp")) return "annual-mvp";
  if (isNotificationKind(notification, "birthday")) {
    return "birthday";
  }

  if (isNotificationKind(notification, "match-registration")) {
    return "match-registration";
  }

  if (
    isNotificationKind(notification, "fee-defined") ||
    isNotificationKind(notification, "fee-reminder")
  ) {
    return "fee";
  }

  if (isNotificationKind(notification, "mvp")) {
    return "mvp";
  }

  if (isNotificationKind(notification, "upcoming-match")) {
    return "upcoming-match";
  }

  return "all";
}

export function getNotificationTypeLabel(notification: AppNotification) {
  if (notification.referenceId?.startsWith("manual:")) return "Personalizada";
  if (isNotificationKind(notification, "annual-mvp")) return "MVP del año";
  if (isNotificationKind(notification, "birthday")) {
    return "Cumpleaños";
  }

  if (isNotificationKind(notification, "match-registration")) {
    return "Registros DT";
  }

  if (isNotificationKind(notification, "upcoming-match")) {
    return "Próximo partido";
  }

  if (isNotificationKind(notification, "fee-defined")) {
    return "Cuota definida";
  }

  if (isNotificationKind(notification, "fee-reminder")) {
    return "Cuota vencida";
  }

  if (isNotificationKind(notification, "mvp")) {
    return "Votar MVP";
  }

  return "Otra";
}

function isNotificationKind(
  notification: AppNotification,
  kind: NonNullable<AppNotification["notificationKind"]>,
) {
  return (
    notification.notificationKind === kind ||
    (kind === "upcoming-match" &&
      notification.referenceId?.startsWith("upcoming-match-coach:") === true) ||
    notification.referenceId?.startsWith(`${kind}:`) === true
  );
}
