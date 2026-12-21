import { FinanceStore } from "@/services/database/finance-store";
import { type UpdatePlayerFeeStatusInput } from "@/types/dashboard";
import type { FeeRecord } from "@/services/database/records/fees/types";
import { mapRowsToPlayers } from "@/services/database/players/parse-player-rows";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { getTodayIsoDate } from "@/services/database/records/shared/dates";
import { createId } from "@/services/database/records/shared/id";

/** Actualiza una cuota manual o de proveedor sin reemplazar un importe ya registrado. */
export async function saveFeeStatus(
  input: UpdatePlayerFeeStatusInput,
  readPlayers: () => Promise<unknown[][]>,
) {
  assertValidPeriod(input.period);
  const store = new FinanceStore();
  const existing = (await store.list<FeeRecord>("fees")).find(
    (f) => f.playerId === input.playerId && f.period === input.period,
  );
  const player =
    existing?.amount != null
      ? undefined
      : mapRowsToPlayers(await readPlayers()).find((p) => p.id === input.playerId);
  if (!player && !existing) throw new Error("No se encontró el jugador.");
  await store.save("fees", {
    ...existing,
    id: existing?.id || createId("fee"),
    playerId: input.playerId,
    period: input.period,
    amount: existing?.amount ?? player?.monthlyFee ?? 0,
    status: input.status === "paid" ? "paid" : "pending",
    paidAt: input.status === "paid" ? getTodayIsoDate() : "",
  });
}
