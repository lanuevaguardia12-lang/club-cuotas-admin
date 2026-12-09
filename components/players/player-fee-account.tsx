import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPaymentAmount, paymentPeriodLabel } from "@/lib/player-payment";
import type {
  PaymentReceiptRecord,
  PlayerAccountStatement,
} from "@/types/player-payment";

export function PlayerFeeAccount({
  statement,
  receipts,
}: {
  statement: PlayerAccountStatement | null;
  receipts: PaymentReceiptRecord[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Wallet className="text-primary size-5" />
          Cuenta corriente de cuotas
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          Resumen de todas tus cuotas generadas, lo que ya pagaste y lo que queda
          pendiente o vencido.
        </p>
      </CardHeader>
      <CardContent className="grid gap-4">
        {statement ? (
          <>
            <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-3">
              <AccountMetric
                label="Total de cuotas"
                amount={statement.totalChargedCents}
              />
              <AccountMetric label="Total pagado" amount={statement.totalPaidCents} />
              <AccountMetric
                label="Falta pagar"
                amount={statement.balanceCents}
                highlighted
              />
            </div>
            {statement.periods.some((period) => !period.paid) ? (
              <p className="text-muted-foreground text-sm">
                Debés las cuotas de:{" "}
                {statement.periods
                  .filter((period) => !period.paid)
                  .map((period) => paymentPeriodLabel(period.period))
                  .join(", ")}
                .
              </p>
            ) : (
              <p className="text-muted-foreground text-sm">
                No tenés cuotas pendientes ni vencidas.
              </p>
            )}
            {statement.periods.length ? (
              <details className="border-border rounded-md border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  Ver movimientos de cuotas ({statement.periods.length})
                </summary>
                <ol className="mt-3 grid gap-2">
                  {statement.periods.map((period) => (
                    <li
                      key={period.period}
                      className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm"
                    >
                      <span className="capitalize">
                        {paymentPeriodLabel(period.period)}
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-muted-foreground">
                          {period.paid ? "Pagado" : "Pendiente"}
                        </span>
                        <strong className="inline-flex items-center gap-1 tabular-nums">
                          {period.paid ? (
                            <ArrowDownLeft className="size-4 text-emerald-600" />
                          ) : (
                            <ArrowUpRight className="size-4 text-amber-600" />
                          )}
                          {formatPaymentAmount(period.amountCents)}
                        </strong>
                      </span>
                    </li>
                  ))}
                </ol>
              </details>
            ) : (
              <p className="text-muted-foreground text-sm">
                Todavía no hay cuotas generadas para este jugador.
              </p>
            )}
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            No pudimos calcular la cuenta corriente en este momento.
          </p>
        )}

        {receipts.length ? (
          <details className="border-border rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">
              Comprobantes cargados ({receipts.length})
            </summary>
            <ul className="mt-3 grid gap-2">
              {receipts.map((receipt) => (
                <li
                  key={receipt.id}
                  className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-2 text-sm"
                >
                  <div>
                    <p className="font-medium tabular-nums">
                      {formatPaymentAmount(receipt.totalCents)}
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs capitalize">
                      {receipt.quotas
                        .map((quota) => paymentPeriodLabel(quota.period))
                        .join(" · ")}
                    </p>
                  </div>
                  <a
                    href={`/api/payment-receipts/${receipt.id}`}
                    className="text-primary inline-flex min-h-11 items-center font-medium"
                  >
                    Ver comprobante
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}

function AccountMetric({
  label,
  amount,
  highlighted = false,
}: {
  label: string;
  amount: number;
  highlighted?: boolean;
}) {
  return (
    <div
      className={
        highlighted
          ? "border-primary/20 bg-primary/5 flex aspect-square flex-col justify-between rounded-md border p-3 sm:p-4"
          : "border-border flex aspect-square flex-col justify-between rounded-md border p-3 sm:p-4"
      }
    >
      <p className="text-muted-foreground text-xs leading-snug">{label}</p>
      <p className="text-lg font-semibold break-words tabular-nums sm:text-xl">
        {formatPaymentAmount(amount)}
      </p>
    </div>
  );
}
