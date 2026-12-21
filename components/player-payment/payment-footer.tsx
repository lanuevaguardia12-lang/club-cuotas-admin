import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPaymentAmount } from "@/lib/player-payment/format";
import { type PaymentMethod } from "@/types/player-payment";

export function PaymentFooter({
  count,
  total,
  paymentMethod,
  hasFiles,
  pending,
  error,
  onPick,
}: {
  count: number;
  total: number;
  paymentMethod: PaymentMethod;
  hasFiles: boolean;
  pending: boolean;
  error: string;
  onPick: () => void;
}) {
  const canSubmit = paymentMethod === "efectivo" || hasFiles;
  return (
    <section className="bg-card/95 border-border fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-2xl min-w-0 rounded-2xl border p-4 shadow-lg backdrop-blur sm:p-5 lg:static lg:mx-0 lg:w-full">
      <div
        className="mb-3 flex min-w-0 items-center justify-between gap-3"
        aria-live="polite"
      >
        <div className="min-w-0">
          <p className="text-muted-foreground text-xs">Total a pagar</p>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {count} cuota{count === 1 ? "" : "s"} seleccionada
            {count === 1 ? "" : "s"}
          </p>
        </div>
        <strong className="text-2xl tabular-nums">{formatPaymentAmount(total)}</strong>
      </div>
      <Button
        className="min-h-12 w-full text-base"
        type={canSubmit ? "submit" : "button"}
        onClick={canSubmit ? undefined : onPick}
        disabled={pending || !count}
      >
        {pending ? (
          <>
            <LoaderCircle className="size-5 animate-spin" />
            {paymentMethod === "efectivo"
              ? "Registrando pago…"
              : "Analizando comprobante…"}
          </>
        ) : paymentMethod === "efectivo" ? (
          "Confirmar pago en efectivo"
        ) : hasFiles ? (
          "Confirmar pago"
        ) : (
          "Cargar comprobante"
        )}
      </Button>
      <p role="status" className="text-muted-foreground mt-2 text-center text-xs">
        {pending && paymentMethod === "transferencia"
          ? "Estamos verificando si el importe cubre las cuotas seleccionadas."
          : "Al confirmar, las cuotas seleccionadas se marcarán como pagadas."}
      </p>
      {error ? (
        <p role="alert" className="text-destructive mt-3 text-sm">
          {error}
        </p>
      ) : null}
    </section>
  );
}
