import "server-only";
import { formatPeriod } from "@/lib/notifications/format-period";
import { type FeePlayerCalculation } from "@/types/fee-calculator";

export function buildDefinedFeeNotificationMessage(
  calculation: FeePlayerCalculation,
  period: string,
) {
  return `${calculation.playerName}, ya está definida tu cuota para ${formatPeriod(
    period,
  )}: ${formatCurrency(calculation.finalQuota)}. Hacé click y registrá tu pago.`;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    currency: "ARS",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value);
}
