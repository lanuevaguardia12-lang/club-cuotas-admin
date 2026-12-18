import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { createPlayerSearch } from "@/lib/players/search-players";
import { PlayersDesktopTable } from "./players-desktop-table";
import { PlayersMobileList } from "./players-mobile-list";
import type { PlayerListProps } from "./player-list-props";

export function DirectoryResults({ players, ...actions }: PlayerListProps) {
  const [query, setQuery] = useState("");
  const search = useMemo(() => createPlayerSearch(players), [players]);
  const filteredPlayers = useMemo(() => search(query), [search, query]);
  return (
    <section className="grid gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Base de jugadores</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Alta y edición del padrón que alimenta el calculador de cuota.
          </p>
        </div>

        <div className="grid gap-2 lg:w-[360px]">
          <label className="relative">
            <span className="sr-only">Buscar jugadores</span>
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar nombre, teléfono, posición..."
              className="border-input bg-background focus:ring-ring h-10 w-full rounded-md border px-3 pl-9 text-sm outline-none focus:ring-2"
            />
          </label>
        </div>
      </div>

      <PlayersDesktopTable {...actions} players={filteredPlayers} />
      <PlayersMobileList {...actions} players={filteredPlayers} />

      <p className="text-muted-foreground text-sm">{filteredPlayers.length} resultados</p>
    </section>
  );
}
