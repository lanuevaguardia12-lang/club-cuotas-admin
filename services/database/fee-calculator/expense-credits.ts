import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { type PlayerExpenseCredit } from "@/types/fee-calculator";

/** Acumula los gastos del mes anterior en el orden del registro, sin redondeos intermedios. */
export function sumExpenseCredits(credits: PlayerExpenseCredit[], period: string) {
  const totals = new Map<string, number>();
  for (const credit of credits) {
    if (credit.period !== period) continue;
    const key = normalizeClubPlayerName(credit.playerName);
    totals.set(key, (totals.get(key) ?? 0) + credit.amount);
  }
  return totals;
}
