import { Wallet } from "lucide-react";
import { formatPaymentAmount, paymentDebtDescription } from "@/lib/player-payment/format";
import { type PlayerPaymentData } from "@/types/player-payment";

export function DebtSummary({ data }: { data: PlayerPaymentData }) {
  return (
    <>
      <section className="bg-primary text-primary-foreground overflow-hidden rounded-2xl p-5 shadow-sm sm:p-7">
        <div className="flex items-center gap-2 text-sm opacity-90">
          <Wallet className="size-4" />
          Tu deuda actual
        </div>
        <p className="mt-3 text-4xl leading-tight font-semibold tracking-tight break-words tabular-nums sm:text-5xl">
          {formatPaymentAmount(data.totalDebtCents)}
        </p>
        <p className="mt-3 max-w-lg text-sm leading-relaxed opacity-90">
          {data.quotas.length
            ? `Correspondiente a ${paymentDebtDescription(data.quotas)}.`
            : "Estás al día con tus cuotas definidas."}
        </p>
      </section>
      {data.undefinedPeriods.length ? (
        <p className="text-muted-foreground rounded-xl border border-dashed p-3 text-sm">
          Hay {data.undefinedPeriods.length} cuota
          {data.undefinedPeriods.length > 1 ? "s" : ""} todavía sin definir. Se sumarán
          cuando el club confirme sus importes.
        </p>
      ) : null}
    </>
  );
}
