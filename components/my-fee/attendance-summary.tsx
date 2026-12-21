import { ListChecks } from "lucide-react";
import { formatPeriod } from "@/lib/player-profile";
import { type PlayerMonthMatchSummary } from "@/types/dashboard";
import { MatchList } from "@/components/my-fee/match-list";
import { formatPercent } from "@/lib/player-payment/month-format";

export function CurrentQuotaAttendanceSummary({
  currentPeriod,
  summary,
}: {
  currentPeriod: string;
  summary: PlayerMonthMatchSummary;
}) {
  return (
    <div className="border-primary/20 bg-primary/5 rounded-md border p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <ListChecks className="text-primary size-4" />
            Asistencia aplicada a {formatPeriod(currentPeriod)}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            Se toma {formatPeriod(summary.evaluatedPeriod)}: {summary.playedMatches}/
            {summary.totalMatches} partidos · {formatPercent(summary.attendanceRate)}
          </p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
        <MatchList
          emptyText="Sin partidos presentes."
          matches={summary.presentMatches}
          title="Estuvo"
        />
        <MatchList
          emptyText="Sin partidos ausentes."
          matches={summary.absentMatches}
          title="No estuvo"
        />
      </div>
    </div>
  );
}
