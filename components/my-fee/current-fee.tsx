import { FeePanel } from "./fee-panel";
import { CurrentQuotaAttendanceSummary } from "./attendance-summary";
import { UndefinedQuotaNotice } from "./undefined-quota-notice";
import { PaymentAliasPanel } from "./payment-alias-panel";
import { PaymentFormButton } from "@/components/players/payment-form-button";
import type { PlayerYearMonth } from "@/types/dashboard";

interface CurrentFeeProps {
  month?: PlayerYearMonth;
  currentPeriod: string;
  name: string;
  category: string;
  pending: number;
  alias: string;
}

export function CurrentFee({
  month,
  currentPeriod,
  name,
  category,
  pending,
  alias,
}: CurrentFeeProps) {
  return (
    <FeePanel month={month} currentPeriod={currentPeriod}>
      {month?.quotaStatus === "undefined" ? (
        <UndefinedQuotaNotice month={month} />
      ) : (
        month?.status === "unpaid" && (
          <PaymentFormButton
            className="h-11 w-full"
            period={month.period}
            playerName={name}
          />
        )
      )}
      <PaymentAliasPanel alias={alias} />
      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-1 text-xs">
        <span>{[name, category].filter(Boolean).join(" · ")}</span>
        <span>
          {pending === 0
            ? "Sin cuotas pendientes"
            : pending === 1
              ? "1 cuota pendiente"
              : pending + " cuotas pendientes"}
        </span>
      </div>
      {month?.matchSummary && (
        <CurrentQuotaAttendanceSummary
          currentPeriod={month.period}
          summary={month.matchSummary}
        />
      )}
    </FeePanel>
  );
}
