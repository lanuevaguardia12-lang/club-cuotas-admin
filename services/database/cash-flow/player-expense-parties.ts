import { DirectoryStore } from "@/services/database/directory-store";
import { CashFlowInputError } from "@/lib/cash-flow-errors";
import type { CreatePlayerQuotaExpenseInput } from "@/types/player-expenses";

/** Para altas se requiere un jugador activo. Al editar se admite un jugador inactivo del padrón. */
export async function resolveExpenseParties(
  input: CreatePlayerQuotaExpenseInput,
  mode: "create" | "update",
) {
  const [playerRecords, teamRecords] = await Promise.all([
    new DirectoryStore().list("players"),
    new DirectoryStore().list("teams"),
  ]);
  const player = playerRecords.find((candidate) => candidate.id === input.playerId);
  if (mode === "create" && player?.status !== "active") {
    throw new CashFlowInputError("Elegí un jugador activo del plantel.");
  }
  if (!player) throw new CashFlowInputError("Elegí un jugador válido del plantel.");
  const rival = input.rivalId
    ? teamRecords.find((candidate) => candidate.id === input.rivalId)
    : undefined;
  if (input.rivalId && !rival) {
    throw new CashFlowInputError("El rival seleccionado ya no está disponible.");
  }

  return {
    player: { id: player.id!, name: String(player.name ?? "") },
    rival: rival ? { id: rival.id!, name: String(rival.name ?? "") } : undefined,
  };
}
