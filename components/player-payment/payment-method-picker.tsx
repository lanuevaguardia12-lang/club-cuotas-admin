import { type PaymentMethod } from "@/types/player-payment";

export function PaymentMethodPicker({
  paymentMethod,
  paymentAlias,
  onChange,
  onError,
}: {
  paymentMethod: PaymentMethod;
  paymentAlias: string;
  onChange: (method: PaymentMethod) => void;
  onError: (error: string) => void;
}) {
  return (
    <>
      <section className="bg-card border-border min-w-0 rounded-2xl border p-4 sm:p-6">
        <label htmlFor="payment-method" className="font-semibold">
          ¿Cómo vas a pagar?
        </label>
        <select
          id="payment-method"
          value={paymentMethod}
          onChange={(event) => onChange(event.target.value as PaymentMethod)}
          className="border-input bg-background mt-3 min-h-12 w-full rounded-xl border px-3"
        >
          <option value="transferencia">Transferencia</option>
          <option value="efectivo">Efectivo</option>
        </select>
      </section>
      {paymentMethod === "transferencia" && paymentAlias ? (
        <section className="bg-card border-border min-w-0 rounded-2xl border p-4 sm:p-6">
          <h2 className="font-semibold">Transferí al alias del club</h2>
          <div className="mt-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 font-medium break-all">{paymentAlias}</p>
            <button
              type="button"
              className="text-primary min-h-11 text-sm font-medium"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(paymentAlias);
                } catch {
                  onError("No se pudo copiar. Podés seleccionar el alias y copiarlo.");
                }
              }}
            >
              Copiar alias
            </button>
          </div>
        </section>
      ) : null}
    </>
  );
}
