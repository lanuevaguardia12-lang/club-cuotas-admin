import { type NotificationDeliveryStatus } from "@/types/premium";

export function getDeliveryStatusLabel(status: NotificationDeliveryStatus) {
  const labels: Record<NotificationDeliveryStatus, string> = {
    created: "Registrada",
    failed: "Falló",
    no_subscription: "Sin dispositivo",
    sent: "Enviada",
    skipped: "Omitida",
  };

  return labels[status];
}

export function getDeliveryStatusVariant(status: NotificationDeliveryStatus) {
  if (status === "sent") {
    return "success";
  }

  if (status === "failed") {
    return "danger";
  }

  if (status === "no_subscription" || status === "skipped") {
    return "warning";
  }

  return "secondary";
}
