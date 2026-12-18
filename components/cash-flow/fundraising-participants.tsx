import { useMemo } from "react";
import { splitFundraisingAmount } from "@/lib/fundraising";
import { type PlayerDirectoryItem } from "@/types/players";
import { formatPreciseCurrency } from "@/lib/cash-flow/format";
import type { useTransactionEditor } from "@/components/cash-flow/use-transaction-editor";

export type PlayerDirectoryItemForCash = Pick<
  PlayerDirectoryItem,
  "id" | "name" | "status"
>;
export function FundraisingParticipants({
  editor,
  canWrite,
  players,
  playersError,
}: {
  editor: ReturnType<typeof useTransactionEditor>;
  canWrite: boolean;
  players: PlayerDirectoryItemForCash[];
  playersError?: string;
}) {
  const {
    playerSearch,
    setPlayerSearch,
    participantPlayerIds,
    amount,
    register,
    errors,
  } = editor;
  const playerNames = useMemo(
    () => new Map(players.map((player) => [player.id, player.name])),
    [players],
  );
  const allocations = useMemo(
    () =>
      Number.isSafeInteger(Math.round(amount * 100)) &&
      Math.round(amount * 100) > 0 &&
      participantPlayerIds.length > 0
        ? splitFundraisingAmount(amount, participantPlayerIds)
        : [],
    [amount, participantPlayerIds],
  );
  const filteredPlayers = players.filter((player) =>
    player.name
      .toLocaleLowerCase("es")
      .includes(playerSearch.trim().toLocaleLowerCase("es")),
  );
  return (
    <fieldset className="border-border grid gap-3 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">Jugadores que participaron</legend>
      <p className="text-muted-foreground text-sm">
        La recaudación se reparte entre los jugadores seleccionados y queda como saldo a
        favor en cada ficha.
      </p>
      <input
        type="search"
        aria-label="Buscar participantes"
        placeholder="Buscar jugador"
        value={playerSearch}
        onChange={(event) => setPlayerSearch(event.target.value)}
        className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
      />
      <div className="grid max-h-60 gap-1 overflow-y-auto">
        {filteredPlayers.map((player) => (
          <label key={player.id} className="flex min-h-10 items-center gap-3 text-sm">
            <input
              type="checkbox"
              value={player.id}
              {...register("participantPlayerIds")}
              disabled={!canWrite}
              className="accent-primary size-4"
            />
            <span>
              {player.name}
              {player.status === "inactive" ? " (inactivo)" : ""}
            </span>
          </label>
        ))}
        {filteredPlayers.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hay jugadores para mostrar.</p>
        ) : null}
      </div>
      {playersError ? (
        <p role="alert" className="text-destructive text-sm">
          {playersError}
        </p>
      ) : null}
      {errors.participantPlayerIds?.message ? (
        <p role="alert" className="text-destructive text-sm">
          {errors.participantPlayerIds.message}
        </p>
      ) : null}
      <div aria-live="polite" className="bg-muted grid gap-2 rounded-md p-3 text-sm">
        <p className="font-medium">
          {participantPlayerIds.length} jugadores seleccionados
        </p>
        {allocations.length > 0 ? (
          <>
            <p>
              {formatPreciseCurrency(amount)} ÷ {allocations.length} jugadores
              {allocations.every(
                (allocation) => allocation.amount === allocations[0].amount,
              )
                ? ` = ${formatPreciseCurrency(allocations[0].amount)} a favor de cada uno.`
                : ". Los centavos restantes se distribuyen entre los participantes."}
            </p>
            <ul className="grid max-h-44 gap-1 overflow-y-auto">
              {allocations.map((allocation) => (
                <li key={allocation.playerId} className="flex justify-between gap-2">
                  <span>
                    {playerNames.get(allocation.playerId) ?? allocation.playerId}
                  </span>
                  <span className="shrink-0 font-medium">
                    {formatPreciseCurrency(allocation.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Ingresá el monto y seleccioná participantes para ver el reparto.</p>
        )}
      </div>
    </fieldset>
  );
}
