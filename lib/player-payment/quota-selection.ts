import { type PayableQuota, type PlayerPaymentData } from "@/types/player-payment";

export function moneyCents(amount: number) {
  const value = Math.round((amount + Number.EPSILON) * 100);
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Importe inválido.");
  return value;
}
export function selectPaymentQuotas(data: PlayerPaymentData, expected: PayableQuota[]) {
  const selected = expected
    .map((item) => {
      const quota = data.quotas.find((q) => q.period === item.period);
      if (!quota || quota.amountCents !== item.amountCents)
        throw new Error(
          "Las cuotas cambiaron o alguna ya está pagada. Actualizá la pantalla y volvé a seleccionar.",
        );
      return quota;
    })
    .sort((a, b) => a.period.localeCompare(b.period));
  const total = selected.reduce((sum, q) => sum + q.amountCents, 0);
  if (!Number.isSafeInteger(total) || total <= 0)
    throw new Error("El total a pagar no es válido.");
  return { selected, total };
}
