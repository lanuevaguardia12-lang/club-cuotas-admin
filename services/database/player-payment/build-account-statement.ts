import { moneyCents } from "@/lib/player-payment";
import { type PlayerAccountStatement } from "@/types/player-payment";
import type { FinanceCalculationInputs } from "@/services/database/records/fees/types";
import { mapRowsToPlayerDirectoryItems } from "@/services/database/players/parse-player-rows";
import {
  buildPlayerLookupKeys,
  lookupSetsIntersect,
} from "@/services/database/players/identity";
import { preparePlayerPeriods } from "@/services/database/player-payment/prepare-player-periods";

/** Las cuotas pagadas conservan el importe histórico aunque cambie el calculador. */
export function buildAccountStatement(
  playerId: string,
  inputs: FinanceCalculationInputs,
): PlayerAccountStatement {
  const { playersRows } = inputs;
  const lookupKeys = buildPlayerLookupKeys(playerId);
  const directoryPlayer = mapRowsToPlayerDirectoryItems(playersRows).find((player) =>
    lookupSetsIntersect(buildPlayerLookupKeys(player.id, player.name), lookupKeys),
  );
  if (!directoryPlayer) throw new Error("No se encontró el jugador.");

  const { playerFees, periods, calculate } = preparePlayerPeriods(
    inputs,
    directoryPlayer.id,
  );
  const statementPeriods: PlayerAccountStatement["periods"] = [];
  for (const period of periods) {
    const fee = playerFees.get(period);
    let amount = fee?.amount ?? 0;
    if (fee?.status !== "paid") {
      const calculationData = calculate(period);
      if (calculationData.source.status === "error")
        throw new Error("No se pudo calcular la cuenta corriente.");
      const playerCalculation = calculationData.playerCalculations.find(
        (candidate) => candidate.playerId === directoryPlayer.id,
      );
      amount = playerCalculation?.finalQuota ?? amount;
    }
    if (amount <= 0) continue;
    statementPeriods.push({
      period,
      amountCents: moneyCents(amount),
      paid: fee?.status === "paid",
      paidAt: fee?.paidAt ?? "",
    });
  }
  const totalChargedCents = statementPeriods.reduce(
    (sum, period) => sum + period.amountCents,
    0,
  );
  const totalPaidCents = statementPeriods.reduce(
    (sum, period) => sum + (period.paid ? period.amountCents : 0),
    0,
  );
  return {
    totalChargedCents,
    totalPaidCents,
    balanceCents: totalChargedCents - totalPaidCents,
    periods: statementPeriods.sort((a, b) => b.period.localeCompare(a.period)),
  };
}
