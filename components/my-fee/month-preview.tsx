import { CalendarDays, CalendarClock } from "lucide-react";
import { PaymentFormButton } from "@/components/players/payment-form-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPeriod } from "@/lib/player-profile";
import { type PlayerYearMonth } from "@/types/dashboard";
import { MonthStatusBadge } from "@/components/my-fee/month-status";
import { isPayablePendingMonth } from "@/lib/player-payment/months";

export function MonthPreviewCard({
  currentPeriod,
  emptyText,
  icon,
  month,
  playerName,
  title,
}: {
  currentPeriod: string;
  emptyText: string;
  icon: "next" | "previous";
  month?: PlayerYearMonth;
  playerName: string;
  title: string;
}) {
  const Icon = icon === "next" ? CalendarClock : CalendarDays;
  const canPayMonth = month ? isPayablePendingMonth(month, currentPeriod) : false;

  return (
    <Card className="club-animate-fade-up">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Icon className="text-primary size-4" />
            {title}
          </CardTitle>
          <p className="text-muted-foreground mt-2 text-sm">
            {month ? formatPeriod(month.period) : emptyText}
          </p>
        </div>
        {month ? <MonthStatusBadge currentPeriod={currentPeriod} month={month} /> : null}
      </CardHeader>
      <CardContent>
        {month ? (
          <div className="grid gap-3">
            <p className="text-2xl font-semibold">{month.amount}</p>
            <div className="grid gap-1 text-sm">
              {month.quotaStatus === "undefined" ? (
                <p className="text-muted-foreground">Monto parcial</p>
              ) : null}
              <p className="text-muted-foreground">Vence {month.dueDate}</p>
              {month.paidAt ? (
                <p className="text-muted-foreground">Pagada el {month.paidAt}</p>
              ) : null}
            </div>
            {canPayMonth ? (
              <div className="flex flex-wrap items-center gap-2">
                <PaymentFormButton period={month.period} playerName={playerName} />
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">Sin datos para mostrar.</p>
        )}
      </CardContent>
    </Card>
  );
}
