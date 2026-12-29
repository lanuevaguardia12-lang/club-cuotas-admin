import { ChevronDown, ListChecks } from "lucide-react";
import { formatPeriod } from "@/lib/player-profile";
import type { PlayerMonthMatchSummary } from "@/types/dashboard";
import { MatchList } from "./match-list";
import { formatPercent } from "@/lib/player-payment/month-format";

export function CurrentQuotaAttendanceSummary({
  currentPeriod,
  summary,
}: {
  currentPeriod: string;
  summary: PlayerMonthMatchSummary;
}) {
  return (
    <details className="group border-t pt-2">
      <summary className="flex cursor-pointer list-none items-center gap-2 py-1.5 text-sm font-semibold">
        <ListChecks aria-hidden className="text-primary size-4" />
        Asistencia
        <span className="ml-auto text-xs font-medium">
          {summary.playedMatches}/{summary.totalMatches} ·{" "}
          {formatPercent(summary.attendanceRate)}
        </span>
        <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
      </summary>
      <p className="text-muted-foreground mt-2 text-xs">
        Para la cuota de {formatPeriod(currentPeriod)} se toma la asistencia de{" "}
        {formatPeriod(summary.evaluatedPeriod)}.
      </p>
      <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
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
    </details>
  );
}
