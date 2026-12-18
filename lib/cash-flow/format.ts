const monthLabel = new Intl.DateTimeFormat("es-AR", { month: "short" });
const integerFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const amountFormatter = new Intl.NumberFormat("es-AR", {
  currency: "ARS",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
  style: "currency",
});
export function formatPreciseCurrency(value: number) {
  return amountFormatter.format(value);
}
export function formatPeriodLabel(period: string) {
  const [year, month] = period.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);

  if (Number.isNaN(date.getTime())) {
    return period;
  }

  return monthLabel.format(date);
}
export function formatInteger(value: number) {
  return integerFormatter.format(value);
}
