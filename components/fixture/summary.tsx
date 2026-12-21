import { type FixtureContentProps } from "@/components/fixture/fixture-props";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Trophy, CheckCircle2 } from "lucide-react";
import { NextMatchCard } from "@/components/fixture/next-match-card";
import { PlayedMatchCard } from "@/components/fixture/played-match-card";
import { EmptyInline } from "@/components/fixture/empty-inline";

export function SummaryTab({
  canShareAlternateResultFormats = false,
  data,
  teamProfiles = [],
}: FixtureContentProps) {
  const nextMatch =
    data.nextMatches[0] ?? data.clubMatches.find((match) => match.status === "pending");
  const lastMatch =
    data.lastMatches[0] ??
    [...data.clubMatches].reverse().find((match) => match.status === "played");
  const recentFormMatches =
    data.allCompetitionMatches.length > 0 ? data.allCompetitionMatches : data.matches;

  return (
    <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card className="overflow-hidden">
        <CardHeader className="bg-primary text-primary-foreground">
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-5" />
            Resumen del torneo
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <MetricBox
              label="Posición"
              value={data.clubStanding ? `#${data.clubStanding.position}` : "-"}
            />
            <MetricBox
              label="Ganados"
              value={data.clubStanding ? String(data.clubStanding.won) : "-"}
            />
            <MetricBox
              label="Empatados"
              value={data.clubStanding ? String(data.clubStanding.drawn) : "-"}
            />
            <MetricBox
              label="Perdidos"
              value={data.clubStanding ? String(data.clubStanding.lost) : "-"}
            />
            <MetricBox
              label="Goles a favor"
              value={data.clubStanding ? String(data.clubStanding.goalsFor) : "-"}
            />
            <MetricBox
              label="Goles en contra"
              value={data.clubStanding ? String(data.clubStanding.goalsAgainst) : "-"}
            />
          </div>

          <div className="border-border grid gap-3 border-t pt-4">
            <p className="text-muted-foreground text-xs font-semibold uppercase">
              Próximo partido
            </p>
            {nextMatch ? (
              <NextMatchCard
                match={nextMatch}
                matches={recentFormMatches}
                rows={data.standings}
                teamProfiles={teamProfiles}
              />
            ) : (
              <p className="text-muted-foreground text-sm">
                No hay próximo partido publicado para el equipo.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="text-primary size-5" />
            Último partido
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lastMatch ? (
            <PlayedMatchCard
              canShareAlternateResultFormats={canShareAlternateResultFormats}
              match={lastMatch}
              rows={data.standings}
              teamProfiles={teamProfiles}
            />
          ) : (
            <EmptyInline
              title="Sin partidos jugados"
              detail="Todavía no hay resultados publicados para el equipo."
            />
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/50 rounded-md p-3">
      <p className="text-muted-foreground text-xs font-semibold uppercase">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-normal">{value}</p>
    </div>
  );
}
