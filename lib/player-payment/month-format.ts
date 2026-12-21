import { type PlayerYearMonth } from "@/types/dashboard";

export function getMonthAmountSourceLabel(month: PlayerYearMonth) {
  if (month.amountSource === "calculator") {
    return "Monto tomado del calculador de cuota.";
  }

  if (month.amountSource === "payments") {
    return "Monto tomado del registro de cuotas.";
  }

  return "Sin monto calculado para este mes.";
}

export function formatPercent(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
    style: "percent",
  }).format(value);
}

export function formatShortDate(value: string) {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}
