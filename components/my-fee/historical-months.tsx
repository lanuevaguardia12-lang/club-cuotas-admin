import { ChevronDown, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";

import { getCurrentPeriod } from "@/lib/player-profile";
import { type PlayerYearMonth } from "@/types/dashboard";
import { MonthHistoryRow } from "@/components/my-fee/month-history-row";

export function HistoricalMonthsCard({
  currentPeriod,
  months,
  pendingCount,
  paymentAlias,
  playerName,
  year,
}: {
  currentPeriod?: string;
  months: PlayerYearMonth[];
  pendingCount: number;
  paymentAlias?: string | null;
  playerName: string;
  year: number;
}) {
  const todayPeriod = getCurrentPeriod();

  return (
    <details className="group border-t lg:col-span-2">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 p-4 text-sm font-semibold">
        <History className="text-primary size-4" aria-hidden />
        Historial {year}
        <span className="text-muted-foreground ml-auto text-xs font-normal">
          {months.length} {months.length === 1 ? "cuota" : "cuotas"}
        </span>
        {pendingCount > 0 && (
          <Badge variant="warning">
            {pendingCount} {pendingCount === 1 ? "pendiente" : "pendientes"}
          </Badge>
        )}
        <ChevronDown className="size-4 group-open:rotate-180" aria-hidden />
      </summary>
      <div className="grid gap-2 px-4 pb-4">
        {months.map((month) => (
          <MonthHistoryRow
            current={month.period === currentPeriod}
            currentPeriod={todayPeriod}
            key={month.period}
            month={month}
            paymentAlias={paymentAlias}
            playerName={playerName}
          />
        ))}
      </div>
    </details>
  );
}
