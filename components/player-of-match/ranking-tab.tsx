import { Card, CardContent } from "@/components/ui/card";
import { type PlayerOfMatchData } from "@/types/player-of-match";
import { RankingPlayer } from "@/components/player-of-match/ranking-player";
import { TableHead } from "@/components/player-of-match/table-head";

export function RankingTab({ data }: { data: PlayerOfMatchData }) {
  return (
    <section className="grid min-w-0 gap-4">
      <div>
        <p className="text-muted-foreground text-sm font-medium">Ranking MVP</p>
        <h2 className="mt-1 text-xl font-semibold tracking-normal text-balance">
          Podios acumulados del plantel
        </h2>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="max-w-full overflow-hidden">
            <table className="w-full table-fixed text-xs sm:text-sm">
              <colgroup>
                <col className="w-10 sm:w-14" />
                <col />
                <col className="w-11 sm:w-20" />
                <col className="w-11 sm:w-20" />
                <col className="w-11 sm:w-20" />
                <col className="w-12 sm:w-24" />
              </colgroup>
              <thead>
                <tr className="border-border bg-muted/40 border-b">
                  <TableHead>#</TableHead>
                  <TableHead>Jugador</TableHead>
                  <TableHead className="text-center">
                    <span className="sm:hidden">1º</span>
                    <span className="hidden sm:inline">1º puesto</span>
                  </TableHead>
                  <TableHead className="text-center">
                    <span className="sm:hidden">2º</span>
                    <span className="hidden sm:inline">2º puesto</span>
                  </TableHead>
                  <TableHead className="text-center">
                    <span className="sm:hidden">3º</span>
                    <span className="hidden sm:inline">3º puesto</span>
                  </TableHead>
                  <TableHead className="text-center">
                    <span className="sm:hidden">Tot</span>
                    <span className="hidden sm:inline">Total</span>
                  </TableHead>
                </tr>
              </thead>
              <tbody>
                {data.rankings.mvp.length > 0 ? (
                  data.rankings.mvp.map((row) => (
                    <tr
                      key={row.playerName}
                      className="border-border border-b last:border-0"
                    >
                      <td className="px-2 py-3 font-semibold sm:px-4">#{row.rank}</td>
                      <td className="min-w-0 px-2 py-3 sm:px-4">
                        <RankingPlayer
                          compact
                          name={row.playerName}
                          photoDataUrl={row.photoDataUrl}
                        />
                      </td>
                      <td className="px-2 py-3 text-center font-semibold sm:px-4">
                        {row.firstPlaces}
                      </td>
                      <td className="px-2 py-3 text-center sm:px-4">
                        {row.secondPlaces}
                      </td>
                      <td className="px-2 py-3 text-center sm:px-4">{row.thirdPlaces}</td>
                      <td className="px-2 py-3 text-center font-semibold sm:px-4">
                        {row.totalPodiums}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-muted-foreground h-24 px-4 text-center"
                    >
                      Todavía no hay podios cerrados para armar el ranking.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
