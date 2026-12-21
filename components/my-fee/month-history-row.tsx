import { CheckCircle2, XCircle } from "lucide-react";
import { PaymentAliasCopyButton } from "@/components/players/payment-alias-copy-button";
import { PaymentFormButton } from "@/components/players/payment-form-button";
import { Badge } from "@/components/ui/badge";
import { formatPeriod } from "@/lib/player-profile";
import { type PlayerYearMonth } from "@/types/dashboard";
import { MonthStatusBadge } from "@/components/my-fee/month-status";
import { isPayablePendingMonth } from "@/lib/player-payment/months";
import { getMonthAmountSourceLabel } from "@/lib/player-payment/month-format";

export function MonthHistoryRow({
  current,
  currentPeriod,
  month,
  paymentAlias,
  playerName,
}: {
  current: boolean;
  currentPeriod: string;
  month: PlayerYearMonth;
  paymentAlias?: string | null;
  playerName: string;
}) {
  const canPayMonth = isPayablePendingMonth(month, currentPeriod);
  const Icon = month.status === "paid" ? CheckCircle2 : XCircle;
  const iconTone = getMonthIconTone(month, currentPeriod);

  return (
    <article className="border-border bg-background grid gap-3 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="flex min-w-0 gap-3">
        <div
          className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-md ${iconTone}`}
        >
          <Icon className="size-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium capitalize">{formatPeriod(month.period)}</p>
            {current ? <Badge variant="outline">Actual</Badge> : null}
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            {month.amount} · vence {month.dueDate}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {getMonthAmountSourceLabel(month)}
          </p>
          {month.paidAt ? (
            <p className="text-muted-foreground mt-1 text-xs">Pagada el {month.paidAt}</p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <MonthStatusBadge currentPeriod={currentPeriod} month={month} />
        {canPayMonth ? (
          <>
            <PaymentAliasCopyButton alias={paymentAlias} size="sm" />
            <PaymentFormButton compact period={month.period} playerName={playerName} />
          </>
        ) : null}
      </div>
    </article>
  );
}

function getMonthIconTone(month: PlayerYearMonth, currentPeriod: string) {
  if (month.status === "paid") {
    return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }

  if (month.period > currentPeriod) {
    return "bg-muted text-muted-foreground";
  }

  if (month.quotaStatus === "undefined") {
    return "bg-[#f4ce0f]/10 text-[#8a7200] dark:text-[#f4ce0f]";
  }

  return "bg-destructive/10 text-destructive";
}
