import { type NotificationAuditType } from "@/lib/notifications/manual/types";

type NotificationAuditStatus =
  "all" | "created" | "failed" | "no_subscription" | "sent" | "skipped";

export const typeFilters: Array<{ label: string; value: NotificationAuditType }> = [
  { label: "Todas", value: "all" },
  { label: "Personalizadas", value: "manual" },
  { label: "Próximo partido", value: "upcoming-match" },
  { label: "Cuotas", value: "fee" },
  { label: "MVP", value: "mvp" },
  { label: "MVP del año", value: "annual-mvp" },
  { label: "Registros DT", value: "match-registration" },
  { label: "Cumpleaños", value: "birthday" },
];

export const statusFilters: Array<{ label: string; value: NotificationAuditStatus }> = [
  { label: "Todos", value: "all" },
  { label: "Enviadas", value: "sent" },
  { label: "Fallidas", value: "failed" },
  { label: "Sin dispositivo", value: "no_subscription" },
  { label: "Registradas", value: "created" },
  { label: "Omitidas", value: "skipped" },
];

export function parseTypeFilter(value: string | undefined): NotificationAuditType {
  if (
    value === "annual-mvp" ||
    value === "manual" ||
    value === "fee" ||
    value === "birthday" ||
    value === "match-registration" ||
    value === "mvp" ||
    value === "upcoming-match"
  ) {
    return value;
  }

  return "all";
}

export function parseStatusFilter(value: string | undefined): NotificationAuditStatus {
  if (
    value === "created" ||
    value === "failed" ||
    value === "no_subscription" ||
    value === "sent" ||
    value === "skipped"
  ) {
    return value;
  }

  return "all";
}

export function buildFilterHref(
  tipo: NotificationAuditType,
  estado: NotificationAuditStatus,
) {
  const params = new URLSearchParams();

  if (tipo !== "all") {
    params.set("tipo", tipo);
  }

  if (estado !== "all") {
    params.set("estado", estado);
  }

  const query = params.toString();

  return query ? `/notifications?${query}` : "/notifications";
}
