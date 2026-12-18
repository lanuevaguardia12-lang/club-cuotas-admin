import { roundMoney } from "@/lib/fundraising";
import type { FundraisingBenefitApplication } from "@/types/fundraising";

/** Respeta la primera asignación de cada jugador por aplicación y redondea solo el total mensual. */
export function buildBenefitDiscounts(
  applications: FundraisingBenefitApplication[],
  period: string,
) {
  const totals = new Map<string, number>();
  for (const application of applications) {
    if (application.period !== period) continue;
    const seen = new Set<string>();
    for (const { playerId, amount } of application.allocations) {
      if (seen.has(playerId)) continue;
      seen.add(playerId);
      totals.set(playerId, (totals.get(playerId) ?? 0) + amount);
    }
  }
  return Object.fromEntries(Array.from(totals, ([id, total]) => [id, roundMoney(total)]));
}
