const currencyFormatter = new Intl.NumberFormat("es-AR", {
  currency: "ARS",
  maximumFractionDigits: 0,
  style: "currency",
});
const preciseCurrencyFormatter = new Intl.NumberFormat("es-AR", {
  currency: "ARS",
  maximumFractionDigits: 6,
  style: "currency",
});
const numberFormatter = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 2,
});
const percentFormatter = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 1,
  style: "percent",
});
const periodFormatter = new Intl.DateTimeFormat("es-AR", {
  month: "long",
  year: "numeric",
});
const shortPeriodFormatter = new Intl.DateTimeFormat("es-AR", {
  month: "short",
  year: "2-digit",
});
const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "short",
});

export function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

export function formatPreciseCurrency(value: number) {
  return preciseCurrencyFormatter.format(value);
}

export function formatSignedCurrency(value: number) {
  const sign = value > 0 ? "+" : "";

  return `${sign}${formatCurrency(value)}`;
}

export function formatNumber(value: number) {
  return numberFormatter.format(value);
}

export function formatSignedNumber(value: number) {
  const sign = value > 0 ? "+" : "";

  return `${sign}${formatNumber(value)}`;
}

export function formatPercent(value: number) {
  return percentFormatter.format(value);
}

export function formatPeriod(period: string) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1, 1);

  return periodFormatter.format(date);
}

export function formatShortPeriod(period: string) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1, 1);

  return shortPeriodFormatter.format(date);
}

export function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return dateFormatter.format(date);
}
