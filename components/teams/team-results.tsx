import { Button } from "@/components/ui/button";
import { TeamCrestPreview } from "./team-crest-preview";
import { Card, CardContent } from "@/components/ui/card";
import { Pencil, Search } from "lucide-react";
import { useState, useMemo } from "react";
import { mergeTeamProfiles, type TeamListItem } from "@/lib/teams/merge-team-profiles";
import type { TeamProfile } from "@/types/teams";

export function TeamResults({
  savedTeams,
  detectedTeamNames,
  handleEdit,
}: {
  savedTeams: TeamProfile[];
  detectedTeamNames: string[];
  handleEdit: (team: TeamListItem) => void;
}) {
  const [query, setQuery] = useState("");
  const teams = useMemo(
    () => mergeTeamProfiles(savedTeams, detectedTeamNames),
    [savedTeams, detectedTeamNames],
  );
  const fields = useMemo(
    () => teams.map((team) => [team.name, team.shortName, team.id].map(normalizeSearch)),
    [teams],
  );
  const normalizedQuery = normalizeSearch(query);
  const filteredTeams = normalizedQuery
    ? teams.filter((_, index) =>
        fields[index].some((value) => value.includes(normalizedQuery)),
      )
    : teams;
  return (
    <section className="grid gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Equipos del fixture</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {savedTeams.length} equipos guardados · {detectedTeamNames.length} detectados.
          </p>
        </div>

        <label className="relative lg:w-[360px]">
          <span className="sr-only">Buscar equipos</span>
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar equipo..."
            className="border-input bg-background focus:ring-ring h-10 w-full rounded-md border px-3 pl-9 text-sm outline-none focus:ring-2"
          />
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {filteredTeams.map((team) => (
          <Card key={team.id} className="overflow-hidden">
            <CardContent className="flex items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <TeamCrestPreview
                  className="size-14"
                  crestDataUrl={team.crestDataUrl}
                  fit={{
                    offsetX: team.crestOffsetX,
                    offsetY: team.crestOffsetY,
                    zoom: team.crestZoom,
                  }}
                  name={team.name}
                />
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{team.name}</h3>
                  <p className="text-muted-foreground mt-1 truncate text-sm">
                    Placa: {team.shortName}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {team.detected ? "Detectado en fixture" : "Guardado manual"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => handleEdit(team)}
              >
                <Pencil />
                Editar
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredTeams.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="text-muted-foreground p-6 text-center text-sm">
            No hay equipos para mostrar.
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
