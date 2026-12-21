"use client";

import { useRef } from "react";
import { CheckCircle2 } from "lucide-react";
import { TransferReceiptPicker } from "@/components/player-payment/transfer-receipt-picker";
import { type PlayerPaymentData } from "@/types/player-payment";
import { usePaymentForm } from "@/components/player-payment/use-payment-form";
import { PaymentSuccess } from "@/components/player-payment/payment-success";
import { DebtSummary } from "@/components/player-payment/debt-summary";
import { QuotaPicker } from "@/components/player-payment/quota-picker";
import { PaymentMethodPicker } from "@/components/player-payment/payment-method-picker";
import { PaymentFooter } from "@/components/player-payment/payment-footer";

export function PlayerPaymentForm({
  data,
  initialPeriod,
  paymentAlias,
}: {
  data: PlayerPaymentData;
  initialPeriod?: string;
  paymentAlias: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const {
    selected,
    quotas,
    total,
    paymentMethod,
    files,
    error,
    pending,
    saved,
    setError,
    changeSelection,
    changeFiles,
    changeMethod,
    resetForm,
    submit,
  } = usePaymentForm(data, initialPeriod);
  if (saved) return <PaymentSuccess saved={saved} onReset={resetForm} />;
  return (
    <div className="grid min-w-0 gap-5 pb-60 lg:pb-0">
      <DebtSummary data={data} />
      {data.quotas.length ? (
        <form onSubmit={submit} className="grid min-w-0 gap-5">
          <fieldset disabled={pending} className="grid min-w-0 gap-5 disabled:opacity-70">
            <QuotaPicker
              available={data.quotas}
              selected={selected}
              onChange={changeSelection}
            />
            <PaymentMethodPicker
              paymentMethod={paymentMethod}
              paymentAlias={paymentAlias}
              onChange={changeMethod}
              onError={setError}
            />
            {paymentMethod === "transferencia" ? (
              <TransferReceiptPicker
                files={files}
                input={input}
                onChange={changeFiles}
                onError={setError}
              />
            ) : (
              <p className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
                Al confirmar, se generará una imagen con el recibo de pago en efectivo,
                los meses seleccionados y el monto total.
              </p>
            )}
          </fieldset>
          <PaymentFooter
            count={quotas.length}
            total={total}
            paymentMethod={paymentMethod}
            hasFiles={files.length > 0}
            pending={pending}
            error={error}
            onPick={() => input.current?.click()}
          />
        </form>
      ) : (
        <div className="text-muted-foreground flex items-center gap-2 rounded-xl border p-4">
          <CheckCircle2 className="size-5 text-emerald-600" />
          <p>No tenés cuotas pendientes para pagar.</p>
        </div>
      )}
    </div>
  );
}
