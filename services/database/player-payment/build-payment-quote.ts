import { moneyCents } from "@/lib/player-payment";
import { type PlayerPaymentData } from "@/types/player-payment";
import { type AuthUser } from "@/types/auth";
import type { FinanceCalculationInputs } from "@/services/database/records/fees/types";
import { mapRowsToPlayerDirectoryItems } from "@/services/database/players/parse-player-rows";
import { createClubPlayerId } from "@/services/database/players/identity";
import { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";
import { preparePlayerPeriods } from "@/services/database/player-payment/prepare-player-periods";

/** Resuelve el titular de la deuda sin usar el nombre editable del jugador. */
export function buildPaymentQuote(
  user: AuthUser,
  inputs: FinanceCalculationInputs,
): PlayerPaymentData {
  const { account, playersRows } = inputs;
  const directory = mapRowsToPlayerDirectoryItems(playersRows);
  const identifiers = [account?.playerId, user.playerId, user.id, user.username].filter(
    (id): id is string => Boolean(id),
  );
  const directoryPlayer = identifiers
    .map(
      (id) =>
        directory.find((player) => player.id === id) ||
        directory.find((player) => player.id === createClubPlayerId(id)),
    )
    .find(Boolean);
  if (!directoryPlayer)
    throw new Error("No encontramos un jugador asociado a tu cuenta.");
  const { playerFees, periods, calculate } = preparePlayerPeriods(
    inputs,
    directoryPlayer.id,
  );
  const quotas: PlayerPaymentData["quotas"] = [],
    undefinedPeriods: string[] = [];
  for (const period of periods) {
    const fee = playerFees.get(period);
    if (fee?.status === "paid") continue;
    const data = calculate(period);
    if (data.source.status === "error")
      throw new Error("No se pudo calcular la deuda actual.");
    const calculation = data.playerCalculations.find(
      (p) => p.playerId === directoryPlayer.id,
    );
    if (data.summary.quotaStatus !== "defined") {
      if (data.costs.some((c) => isCostActiveForPeriod(c, data.period)))
        undefinedPeriods.push(data.period);
      continue;
    }
    const amount = calculation?.finalQuota ?? fee?.amount ?? 0;
    if (amount > 0) quotas.push({ period: data.period, amountCents: moneyCents(amount) });
  }
  return {
    playerId: directoryPlayer.id,
    playerName: directoryPlayer.name,
    quotas,
    totalDebtCents: quotas.reduce((sum, q) => sum + q.amountCents, 0),
    undefinedPeriods,
  };
}
