import { CashFlowInputError } from "@/lib/cash-flow-errors";
import { splitFundraisingAmount, roundMoney } from "@/lib/fundraising";
import { mapRowsToPlayers } from "@/services/database/players/parse-player-rows";
import { normalizeCashFlowTransactionInput } from "@/services/database/records/cash-flow/normalize-input";

/** Resuelve el reparto contra el padrón dentro de la transacción de guardado. */
export async function allocateFundraising(
  transaction: ReturnType<typeof normalizeCashFlowTransactionInput>,
  readPlayers: () => Promise<unknown[][]>,
) {
  if (
    transaction.type !== "income" ||
    transaction.scenario !== "real" ||
    transaction.repeatsMonthly
  ) {
    throw new CashFlowInputError(
      "La recaudación debe ser un ingreso real de una sola vez.",
    );
  }
  const playersRows = await readPlayers();
  const players = mapRowsToPlayers(playersRows);
  const playerMap = new Map(players.map((player) => [player.id, player]));
  let allocations;
  try {
    allocations = splitFundraisingAmount(
      transaction.amount,
      transaction.participantPlayerIds ?? [],
    );
  } catch {
    throw new CashFlowInputError(
      "Ingresá un monto válido y seleccioná al menos un jugador.",
    );
  }
  transaction.fundraisingAllocations = allocations.map((allocation) => {
    const player = playerMap.get(allocation.playerId);
    if (!player)
      throw new CashFlowInputError(
        "Uno de los jugadores seleccionados ya no existe en el plantel.",
      );
    return { ...allocation, playerName: player.name };
  });
  transaction.amount = roundMoney(transaction.amount);
}
