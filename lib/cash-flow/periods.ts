import { getCurrentPeriod, getPreviousPeriod } from "@/lib/fee-calculator/periods";

export function getLastPeriods(count: number) {
  const now = new Date();

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    return getCurrentPeriod(date);
  });
}

export function getCashFlowProjectionPeriods(period: string) {
  return Array.from(new Set([...getLastPeriods(12), period])).sort();
}

/** Agrega doce meses de historial para el saldo inicial de la primera proyección. */

export function buildCashFlowCalendar(period: string) {
  const projectionPeriods = getCashFlowProjectionPeriods(period);
  const annualPeriods = getYearPeriods(period);
  const chartPeriods = Array.from(
    new Set([...projectionPeriods, ...annualPeriods]),
  ).sort();
  const firstChartPeriod = chartPeriods[0] ?? period;
  const historyEndPeriod = getPreviousPeriod(firstChartPeriod);
  const historyStartPeriod = addMonthsToPeriod(firstChartPeriod, -12);
  const historyPeriods =
    historyStartPeriod <= historyEndPeriod
      ? getPeriodsBetween(historyStartPeriod, historyEndPeriod)
      : [];

  const ledgerPeriods = Array.from(new Set([...historyPeriods, ...chartPeriods])).sort();
  return { projectionPeriods, annualPeriods, chartPeriods, ledgerPeriods };
}
export function getCashFlowLedgerPeriods(period: string) {
  return buildCashFlowCalendar(period).ledgerPeriods;
}
export function getYearPeriods(period: string) {
  const [year] = period.split("-");

  return Array.from({ length: 12 }, (_, index) => {
    return `${year}-${String(index + 1).padStart(2, "0")}`;
  });
}

export function getPeriodsBetween(startPeriod: string, endPeriod: string) {
  const periods: string[] = [];
  let current = startPeriod;

  while (current <= endPeriod && periods.length < 120) {
    periods.push(current);
    current = addMonthsToPeriod(current, 1);
  }

  return periods;
}

export function addMonthsToPeriod(period: string, monthsToAdd: number) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1 + monthsToAdd, 1);

  return getCurrentPeriod(date);
}
