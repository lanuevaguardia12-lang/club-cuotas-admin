import "server-only";
import type { CoachRecordMatch } from "@/types/coach-records";
import { formatPeriodLabel } from "@/lib/cash-flow/format";
import { formatCurrency } from "@/lib/fee-calculator/format";
import { parseDate } from "@/services/database/record-dates";

export function buildCoachRecordsEmailBody({
  hourlyRate,
  matches,
  paymentPeriod,
  period,
  totalCost,
  totalHours,
}: {
  hourlyRate: number;
  matches: CoachRecordMatch[];
  paymentPeriod: string;
  period: string;
  totalCost: number;
  totalHours: number;
}) {
  const matchLines =
    matches.length > 0
      ? matches
          .map((match) => `${formatCoachRecordDate(match.date)} - ${match.rival}`)
          .join("\n")
      : "No hay partidos con asistencia del DT registrados para este mes.";

  return [
    "Buenas,",
    "",
    "Les envío el desglose del DT.",
    "",
    `Mes trabajado: ${formatPeriodLabel(period)}`,
    `Mes de pago: ${formatPeriodLabel(paymentPeriod)}`,
    "",
    matchLines,
    "",
    `Cantidad de horas reales: ${formatNumberForReport(totalHours)}`,
    `Valor hora DT: ${formatCurrency(hourlyRate)}`,
    `Costo total DT: ${formatCurrency(totalCost)}`,
  ].join("\n");
}

function formatCoachRecordDate(value: string) {
  const parsedDate = parseDate(value);

  if (!parsedDate) {
    return value;
  }

  const [year, month, day] = parsedDate.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
  }).format(date);
}

function formatNumberForReport(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
  }).format(value);
}
