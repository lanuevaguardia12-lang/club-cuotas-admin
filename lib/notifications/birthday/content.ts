import "server-only";
import { type BirthdayPerson } from "@/lib/notifications/birthday/people";
import { type AppNotification } from "@/types/premium";

export function buildBirthdayNotificationContent(
  birthdayPerson: BirthdayPerson,
  self: boolean,
) {
  if (self) {
    return {
      title: "Feliz cumpleaños",
      message:
        "Hoy es un día muy especial. Desde el equipo de La Nueva Guardia te deseamos feliz cumpleaños.",
    };
  }

  return {
    title: `Hoy cumpleaños ${birthdayPerson.name}`,
    message: `Hoy es un día muy especial: es el cumpleaños de ${birthdayPerson.name}.`,
  };
}

export function buildBirthdayDetail(
  birthdayPerson: BirthdayPerson,
  targetDate: string,
  self: boolean,
) {
  return self
    ? `Cumpleaños propio · ${targetDate}`
    : `Cumpleaños de ${birthdayPerson.name} · ${targetDate}`;
}

export function getBirthdayReferenceId({
  birthdayPersonId,
  dateIso,
  recipientUserId,
  self,
}: {
  birthdayPersonId: string;
  dateIso: string;
  recipientUserId: string;
  self: boolean;
}) {
  return `birthday:${dateIso}:${birthdayPersonId}:${recipientUserId}:${
    self ? "self" : "team"
  }`;
}

export function isDeliveredBirthdayNotificationRecord(notification: AppNotification) {
  return (
    notification.referenceId?.startsWith("birthday:") === true &&
    (notification.deliveryStatus === "created" || notification.deliveryStatus === "sent")
  );
}
