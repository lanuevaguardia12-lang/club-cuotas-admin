import { CheckCircle2 } from "lucide-react";
import { ReceiptLinks } from "@/components/player-payment/receipt-links";
import { Button } from "@/components/ui/button";
import { formatPaymentAmount, paymentDebtDescription } from "@/lib/player-payment/format";
import { type PaymentConfirmation } from "@/types/player-payment";

export function PaymentSuccess({
  saved,
  onReset,
}: {
  saved: PaymentConfirmation;
  onReset: () => void;
}) {
  return (
    <section
      role="status"
      className="border-border bg-card grid gap-4 rounded-2xl border p-6"
    >
      <CheckCircle2 className="size-12 text-emerald-600" />
      <h1 className="text-2xl font-semibold">Pago registrado</h1>
      <p>
        Registramos {formatPaymentAmount(saved.totalCents)} para{" "}
        {paymentDebtDescription(
          saved.periods.map((period) => ({ period, amountCents: 0 })),
        )}
        .
      </p>
      <p className="text-muted-foreground text-sm">
        Las cuotas seleccionadas ya figuran como pagadas y se descontaron de tu deuda.
      </p>
      <ReceiptLinks url={saved.receiptUrl} hasSecond={saved.hasSecondReceipt} />
      <Button type="button" onClick={onReset}>
        Volver a mis cuotas pendientes
      </Button>
    </section>
  );
}
