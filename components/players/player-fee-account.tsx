import { ReceiptLinks } from "@/components/player-payment/receipt-links";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";

import { AccountTotals } from "@/components/my-fee/account-totals";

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
    <AccountTotals
      title="Cuotas"
      icon={Wallet}
      label="Saldo pendiente"
      balance={statement ? formatPaymentAmount(statement.balanceCents) : "—"}
      items={
        statement
          ? [
              {
                label: "Total de cuotas",
                value: formatPaymentAmount(statement.totalChargedCents),
              },
              {
                label: "Total pagado",
                value: formatPaymentAmount(statement.totalPaidCents),
              },
            ]
          : []
      }
    >
      {statement ? (
        <>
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
            <>
              <p className="font-medium">Movimientos ({statement.periods.length})</p>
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
            </>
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
                <ReceiptLinks
                  url={`/api/payment-receipts/${receipt.id}`}
                  hasSecond={Boolean(receipt.secondReceipt)}
                />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </AccountTotals>
  );
}
