export function formatPeriod(period: string) {
  if (!/^\d{4}-\d{2}$/.test(period)) {
    return period || "-";
  }

  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1, 1);

  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
  }).format(date);
}
