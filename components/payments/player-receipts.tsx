import { ReceiptLinks } from "@/components/player-payment/receipt-links";
import { formatPaymentAmount, paymentPeriodLabel } from "@/lib/player-payment/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type PaymentReceiptRecord } from "@/types/player-payment";

export function PlayerReceipts({ receipts }: { receipts: PaymentReceiptRecord[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Comprobantes de jugadores</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        {receipts.map((receipt) => (
          <div
            key={receipt.id}
            className="border-border grid min-w-0 gap-2 rounded-xl border p-4 sm:grid-cols-[1fr_auto]"
          >
            <div className="min-w-0">
              <p className="font-medium break-words">{receipt.playerName}</p>
              <p className="text-muted-foreground mt-1 text-sm break-words">
                {receipt.quotas.map((q) => paymentPeriodLabel(q.period)).join(" · ")}
              </p>
              <p className="mt-2 font-semibold tabular-nums">
                {formatPaymentAmount(receipt.totalCents)}
              </p>
            </div>
            <ReceiptLinks
              url={`/api/payment-receipts/${receipt.id}`}
              hasSecond={Boolean(receipt.secondReceipt)}
            />
          </div>
        ))}
        {!receipts.length ? (
          <p className="text-muted-foreground text-sm">
            Todavía no hay comprobantes cargados desde la app.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
