import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  type FeeCalculatorData,
  type FeePlayerCalculation,
} from "@/types/fee-calculator";
import { EmptyTableState, TableHead } from "@/components/fee-calculator/table-parts";
import { MatchDetails } from "@/components/fee-calculator/match-details";
import { Info } from "@/components/fee-calculator/amount-with-help";
import { formatCurrency, formatPercent, formatPeriod } from "@/lib/fee-calculator/format";

export function AttendanceBreakdown({
  data,
  rows,
}: {
  data: FeeCalculatorData;
  rows: FeePlayerCalculation[];
}) {
  return (
    <section className="grid gap-3">
      <div>
        <h2 className="text-lg font-semibold">
          Asistencia de {formatPeriod(data.previousPeriod)}
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {data.summary.totalMatchesPreviousPeriod} partidos jugados en el mes. Este
          porcentaje define la devolución sobre la cuota base del jugador para{" "}
          {formatPeriod(data.previousPeriod)}.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyTableState
          title="Sin jugadores para mostrar"
          description="Cuando cargues jugadores activos en la sección Jugadores, vas a ver acá cuántos partidos jugó cada uno y el porcentaje de asistencia."
        />
      ) : (
        <div className="border-border bg-card hidden overflow-hidden rounded-lg border md:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-muted/60">
                <tr className="border-border border-b">
                  <TableHead>Jugador</TableHead>
                  <TableHead>Partidos del mes</TableHead>
                  <TableHead>Asistió</TableHead>
                  <TableHead>Asistencia</TableHead>
                  <TableHead>Devolución</TableHead>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.playerId}
                    className="border-border border-b last:border-b-0"
                  >
                    <td className="px-4 py-3 font-medium">{row.playerName}</td>
                    <td className="px-4 py-3">{row.totalMatches}</td>
                    <td className="px-4 py-3">
                      <MatchDetails row={row} compact />
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={row.refundPercent > 0 ? "warning" : "success"}>
                        {formatPercent(row.attendanceRate)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div>{formatPercent(row.refundPercent / 100)}</div>
                      <p className="text-muted-foreground text-xs">
                        sobre {formatCurrency(row.previousBaseQuota)}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {rows.length > 0 ? (
        <div className="grid gap-3 md:hidden">
          {rows.map((row) => (
            <Card key={row.playerId}>
              <CardContent className="grid gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{row.playerName}</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {row.playedMatches}/{row.totalMatches} partidos
                    </p>
                  </div>
                  <Badge variant={row.refundPercent > 0 ? "warning" : "success"}>
                    {formatPercent(row.attendanceRate)}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info label="Partidos del mes" value={String(row.totalMatches)} />
                  <Info label="Asistió" value={String(row.playedMatches)} />
                  <Info
                    label="Devolución"
                    value={formatPercent(row.refundPercent / 100)}
                  />
                  <Info
                    label="Base devolución"
                    value={formatCurrency(row.previousBaseQuota)}
                  />
                </div>
                <MatchDetails row={row} compact />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  );
}
