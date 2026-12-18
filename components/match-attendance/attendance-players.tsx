import type { Dispatch, SetStateAction } from "react";
import type { MatchAttendanceDraft } from "@/lib/match-attendance";
import { useState, useMemo } from "react";
import type { PlayerDirectoryItem } from "@/types/players";

type Player = Pick<PlayerDirectoryItem, "id" | "name" | "status">;
const field = "border-input bg-background w-full rounded-md border px-3 py-2";

export function AttendancePlayers({
  draft,
  setDraft,
  players,
  calledPlayerIds,
  unresolvedConvokedNames,
}: {
  draft: MatchAttendanceDraft;
  setDraft: Dispatch<SetStateAction<MatchAttendanceDraft>>;
  players: Player[];
  calledPlayerIds: string[];
  unresolvedConvokedNames: string[];
}) {
  const [search, setSearch] = useState("");

  const selected = new Set(draft.playerIds);
  const { called, others } = useMemo(() => {
    const calledIds = new Set(calledPlayerIds);
    const called: Player[] = [],
      others: Player[] = [];
    const query = search.toLocaleLowerCase("es");
    for (const player of players) {
      if (!player.name.toLocaleLowerCase("es").includes(query)) continue;
      if (calledIds.has(player.id)) called.push(player);
      else others.push(player);
    }
    return { called, others };
  }, [players, calledPlayerIds, search]);
  function playerCheckbox(player: Player) {
    return (
      <label
        key={player.id}
        className="flex min-h-11 items-center gap-3 rounded border p-2 text-sm"
      >
        <input
          type="checkbox"
          className="size-5 shrink-0"
          checked={selected.has(player.id)}
          onChange={({ target: { checked } }) =>
            setDraft((previous) => ({
              ...previous,
              playerIds: checked
                ? [...previous.playerIds, player.id]
                : previous.playerIds.filter((id) => id !== player.id),
            }))
          }
        />
        <span>
          {player.name}
          {player.status === "inactive" ? " (inactivo)" : ""}
        </span>
      </label>
    );
  }
  return (
    <div>
      <p className="mb-2 font-medium">
        Jugadores que ingresaron ({draft.playerIds.length})
      </p>
      <input
        aria-label="Buscar jugador"
        placeholder="Buscar jugador"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className={field}
      />
      {calledPlayerIds.length > 0 ? (
        <>
          <p className="text-muted-foreground mt-2 text-sm">
            Los convocados vienen marcados. Destildá a quienes no ingresaron y tildá a
            quienes sí jugaron.
          </p>
          <div className="mt-3 grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
            {called.map(playerCheckbox)}
          </div>
          <details className="mt-3 rounded-md border p-3 text-sm">
            <summary className="cursor-pointer font-medium">
              Otros jugadores del plantel
            </summary>
            <div className="mt-3 grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
              {others.map(playerCheckbox)}
            </div>
          </details>
        </>
      ) : (
        <>
          <p className="text-muted-foreground mt-2 text-sm">
            No hay una convocatoria cargada para este partido. Marcá los jugadores que
            ingresaron.
          </p>
          <div className="mt-3 grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
            {others.map(playerCheckbox)}
          </div>
        </>
      )}
      {unresolvedConvokedNames.length ? (
        <p role="status" className="text-muted-foreground mt-2 text-sm">
          Hay convocados sin una ficha identificable en el plantel:{" "}
          {unresolvedConvokedNames.join(", ")}. Revisá sus fichas antes de registrarlos.
        </p>
      ) : null}
      {draft.id ? (
        <p className="text-muted-foreground mt-2 text-sm">
          Los nombres históricos que ya no están en el plantel se conservan al guardar.
        </p>
      ) : null}
    </div>
  );
}
