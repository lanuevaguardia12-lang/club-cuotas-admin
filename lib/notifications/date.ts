import { currentPaymentDate } from "@/lib/player-payment/billing-date";

export const getArgentinaDateIso = currentPaymentDate;
export function getArgentinaCurrentPeriod() {
  return getArgentinaDateIso().slice(0, 7);
}
