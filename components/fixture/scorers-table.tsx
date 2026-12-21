import { type LeagueFixtureData, type LeagueScorerRow } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { getScorerShareRows, getTournamentSubtitle } from "@/lib/fixture/rankings";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Trophy } from "lucide-react";
import { RankingShareButton } from "@/components/fixture/ranking-share-button";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { areSameFixtureTeam } from "@/lib/fixture/team-form";
import { cn } from "@/lib/utils";
import { EmptyInline } from "@/components/fixture/empty-inline";

export function ScorersTable({
  data,
  rows,
  teamProfiles,
}: {
  data: LeagueFixtureData;
  rows: LeagueScorerRow[];
  teamProfiles: TeamProfile[];
}) {
  const shareRows = getScorerShareRows(rows);

  return (
    <Card>
      <CardHeader className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-start">
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="text-primary size-4" />
          Tabla de goleadores
        </CardTitle>
        <RankingShareButton
          filePrefix="goleadores"
          primaryLabel="Jugador"
          rows={shareRows}
          secondaryLabel="Club"
          shareText="Tabla de goleadores de La Nueva Guardia"
          shareTitle="Goleadores"
          subtitle={getTournamentSubtitle(data)}
          teamName={APP_TEAM_NAME}
          teamProfiles={teamProfiles}
          title="Goleadores"
          valueLabel="Goles"
        />
      </CardHeader>
      <CardContent className="p-0">
        {rows.length > 0 ? (
          <div className="border-border max-h-[72dvh] overflow-y-auto border-t">
            <table className="w-full table-fixed text-xs sm:text-sm">
              <thead className="bg-muted text-muted-foreground sticky top-0 z-10">
                <tr>
                  <th className="w-10 px-2 py-2 text-left font-semibold">#</th>
                  <th className="px-2 py-2 text-left font-semibold">Jugador</th>
                  <th className="px-2 py-2 text-left font-semibold">Club</th>
                  <th className="w-16 px-2 py-2 text-center font-semibold">Goles</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const isClub = areSameFixtureTeam(row.teamName, APP_TEAM_NAME);

                  return (
                    <tr
                      key={`${row.playerName}-${row.teamName}`}
                      className={cn(
                        "border-border border-t",
                        isClub &&
                          "border-y-2 border-yellow-300 bg-yellow-50/80 font-semibold shadow-[inset_4px_0_0_#f4ce0f] dark:border-yellow-400/70 dark:bg-yellow-950/30",
                      )}
                    >
                      <td className="px-2 py-2 font-bold">{index + 1}</td>
                      <td className="px-2 py-2">
                        <span className="line-clamp-2 font-semibold">
                          {row.playerName}
                        </span>
                      </td>
                      <td className="px-2 py-2">
                        <span
                          className={cn(
                            "line-clamp-2",
                            isClub && "text-yellow-800 dark:text-yellow-200",
                          )}
                        >
                          {row.teamName}
                        </span>
                      </td>
                      <td
                        className={cn(
                          "px-2 py-2 text-center text-base font-bold",
                          isClub && "text-yellow-700 dark:text-yellow-200",
                        )}
                      >
                        {row.goals}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6">
            <EmptyInline
              title="Sin goleadores"
              detail="La liga todavia no publico detalle de goles para esta competencia."
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
