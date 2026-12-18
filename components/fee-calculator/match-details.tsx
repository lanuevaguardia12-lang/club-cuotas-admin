import { type FeePlayerCalculation } from "@/types/fee-calculator";
import { formatPercent, formatDate } from "@/lib/fee-calculator/format";

export function MatchDetails({
  compact = false,
  row,
}: {
  compact?: boolean;
  row: FeePlayerCalculation;
}) {
  return (
    <details className="group">
      <summary className="text-primary inline-flex cursor-pointer list-none items-center gap-2 font-medium">
        <span>
          {compact ? row.playedMatches : `${row.playedMatches}/${row.totalMatches}`}
        </span>
        {compact ? null : (
          <span className="text-muted-foreground text-xs">
            {formatPercent(row.attendanceRate)}
          </span>
        )}
      </summary>
      <div className="border-border bg-background mt-2 grid gap-1 rounded-md border p-2">
        {row.matches.length > 0 ? (
          row.matches.map((match) => (
            <p key={`${row.playerId}-${match.date}-${match.rival}`} className="text-xs">
              {formatDate(match.date)} · {match.rival}
            </p>
          ))
        ) : (
          <p className="text-muted-foreground text-xs">Sin partidos registrados.</p>
        )}
      </div>
    </details>
  );
}
