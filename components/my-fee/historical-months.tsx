import { ChevronDown, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card>
      <details className="group">
        <summary className="cursor-pointer list-none">
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="text-primary size-4" />
                Histórico {year}
              </CardTitle>
              <p className="text-muted-foreground mt-2 text-sm">
                {months.length} cuotas del año disponibles para consultar.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {pendingCount > 0 ? (
                <Badge variant="warning">{pendingCount} pendientes</Badge>
              ) : (
                <Badge variant="success">Al día</Badge>
              )}
              <ChevronDown
                className="text-muted-foreground size-4 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </div>
          </CardHeader>
        </summary>
        <CardContent className="grid gap-2">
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
        </CardContent>
      </details>
    </Card>
  );
}
