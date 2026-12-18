import { type CSSProperties } from "react";
import { StreakFlame } from "@/components/ui/streak-flame";
import { type PlayerStreakRankingRow } from "@/types/player-of-match";
import { RankingPlayer } from "@/components/player-of-match/ranking-player";
import { TableHead } from "@/components/player-of-match/table-head";

export function StreakRankingTable({ rows }: { rows: PlayerStreakRankingRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="text-muted-foreground p-4 text-sm">
        Todavía no hay rachas para mostrar.
      </p>
    );
  }

  return (
    <div className="max-w-full overflow-hidden">
      <table className="w-full table-fixed text-xs sm:text-sm">
        <colgroup>
          <col className="w-10 sm:w-14" />
          <col />
          <col className="w-20 sm:w-28" />
          <col className="w-24 sm:w-40" />
        </colgroup>
        <thead>
          <tr className="border-border bg-muted/40 border-b">
            <TableHead>#</TableHead>
            <TableHead>Jugador</TableHead>
            <TableHead className="text-center leading-tight">
              Rachas
              <br />
              consecutivas
            </TableHead>
            <TableHead>
              <span className="sm:hidden">Última</span>
              <span className="hidden sm:inline">Última asistencia</span>
            </TableHead>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.playerId}
              style={
                { "--club-list-delay": `${Math.min(index, 5) * 35}ms` } as CSSProperties
              }
              className="club-animate-row-in border-border border-b last:border-0"
            >
              <td className="px-2 py-3 font-semibold sm:px-4">#{row.rank}</td>
              <td className="min-w-0 px-2 py-3 sm:px-4">
                <RankingPlayer
                  compact
                  name={row.playerName}
                  photoDataUrl={row.photoDataUrl}
                />
              </td>
              <td className="px-2 py-3 text-center sm:px-4">
                <span className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold">
                  <StreakFlame
                    active={row.currentStreak > 0}
                    className="size-3.5 sm:size-4"
                  />
                  {row.currentStreak}
                </span>
              </td>
              <td className="text-muted-foreground min-w-0 truncate px-2 py-3 sm:px-4">
                {row.lastAttendanceRival
                  ? `vs ${row.lastAttendanceRival}`
                  : "Sin asistencia todavía"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
