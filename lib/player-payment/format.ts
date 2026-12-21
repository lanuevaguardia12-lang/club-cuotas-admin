import { type PayableQuota } from "@/types/player-payment";

export function formatPaymentAmount(cents: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
}
export function paymentPeriodLabel(period: string) {
  const [year, month] = period.split("-").map(Number);
  return new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(
    new Date(year, month - 1, 1),
  );
}
export function paymentDebtDescription(quotas: PayableQuota[]) {
  if (quotas.length > 3)
    return `${quotas.length} cuotas pendientes, desde ${paymentPeriodLabel(quotas[0].period)} hasta ${paymentPeriodLabel(quotas.at(-1)!.period)}`;
  return new Intl.ListFormat("es-AR", { style: "long", type: "conjunction" }).format(
    quotas.map((q) => paymentPeriodLabel(q.period)),
  );
}
