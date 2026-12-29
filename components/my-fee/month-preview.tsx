import { CalendarDays, CalendarClock } from "lucide-react";
import { PaymentFormButton } from "@/components/players/payment-form-button";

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
    <article className="grid min-w-0 content-start gap-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon aria-hidden className="text-primary size-4" />
          {title}
        </h2>
        {month && <MonthStatusBadge currentPeriod={currentPeriod} month={month} />}
      </div>
      {month ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="text-muted-foreground flex-1 text-xs">
            <p className="text-foreground text-sm capitalize">
              {formatPeriod(month.period)}
            </p>
            {month.dueDate && <p>Vence el {month.dueDate}</p>}
            {month.paidAt && <p>Pagada el {month.paidAt}</p>}
          </div>
          <strong className="font-[family-name:var(--club-display)] text-xl font-normal">
            {month.amount}
          </strong>
          {canPayMonth && (
            <PaymentFormButton period={month.period} playerName={playerName} />
          )}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">{emptyText}</p>
      )}
    </article>
  );
}
