import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  type PlayerPaymentData,
  type PaymentMethod,
  type PaymentConfirmation,
} from "@/types/player-payment";
import { submitPayment } from "@/lib/player-payment/submit-payment";

/** Mantiene los adjuntos en caso de error y renueva el identificador cuando cambia el pago. */
export function usePaymentForm(data: PlayerPaymentData, initialPeriod?: string) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(() =>
    data.quotas.some((q) => q.period === initialPeriod)
      ? [initialPeriod!]
      : data.quotas.map((q) => q.period),
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("transferencia");
  const [files, setFiles] = useState<File[]>([]),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  const [saved, setSaved] = useState<PaymentConfirmation | null>(null);
  const requestId = useRef<string | null>(null);
  const quotas = data.quotas.filter((q) => selected.includes(q.period));
  const total = quotas.reduce((sum, q) => sum + q.amountCents, 0);
  function resetRequest() {
    setError("");
    requestId.current = null;
  }
  function changeSelection(next: string[]) {
    resetRequest();
    setSelected(next);
  }
  function changeMethod(next: PaymentMethod) {
    resetRequest();
    setPaymentMethod(next);
  }
  function changeFiles(next: File[]) {
    resetRequest();
    setFiles(next);
  }
  function resetForm() {
    setSaved(null);
    setSelected([]);
    changeFiles([]);
    router.refresh();
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError("");
    if (!quotas.length || (paymentMethod === "transferencia" && !files.length)) {
      setError(
        paymentMethod === "transferencia"
          ? "Seleccioná las cuotas y cargá el comprobante."
          : "Seleccioná al menos una cuota.",
      );
      return;
    }
    setPending(true);
    try {
      requestId.current ??= crypto.randomUUID();
      const result = await submitPayment({
        id: requestId.current,
        playerName: data.playerName,
        quotas,
        total,
        paymentMethod,
        files,
      });
      setSaved(result);
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos registrar el pago. Intentá nuevamente.",
      );
    } finally {
      setPending(false);
    }
  }
  return {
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
  };
}
