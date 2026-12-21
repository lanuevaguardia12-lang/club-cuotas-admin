import { ReceiptLinks } from "@/components/player-payment/receipt-links";
import { PaymentReceiptsStore } from "@/services/database/payment-receipts-store";
import { formatPaymentAmount, paymentPeriodLabel } from "@/lib/player-payment/format";
import { logServerError } from "@/lib/log-server-error";

export async function PaymentHistory({
  playerId,
  userId,
}: {
  playerId: string;
  userId: string;
}) {
  let receipts;
  try {
    receipts = await new PaymentReceiptsStore().forPlayer(playerId);
  } catch (error) {
    logServerError("player-payment.history_failed", error);
    return (
      <p className="text-muted-foreground text-sm">
        No pudimos cargar tus últimos comprobantes.
      </p>
    );
  }
  return receipts.length ? (
    <section className="border-border bg-card min-w-0 rounded-2xl border p-4 sm:p-6">
      <h2 className="font-semibold">Tus últimos pagos</h2>
      <ul className="mt-3 divide-y">
        {receipts
          .filter((r) => r.userId === userId)
          .map((receipt) => (
            <li
              key={receipt.id}
              className="flex min-w-0 flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-medium tabular-nums">
                  {formatPaymentAmount(receipt.totalCents)}
                </p>
                <p className="text-muted-foreground text-xs break-words">
                  {receipt.quotas.map((q) => paymentPeriodLabel(q.period)).join(" · ")}
                </p>
              </div>
              <ReceiptLinks
                url={`/api/payment-receipts/${receipt.id}`}
                hasSecond={Boolean(receipt.secondReceipt)}
              />
            </li>
          ))}
      </ul>
    </section>
  ) : null;
}
