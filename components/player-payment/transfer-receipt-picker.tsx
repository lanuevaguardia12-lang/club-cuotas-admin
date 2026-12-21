import type { RefObject } from "react";
import { Upload } from "lucide-react";
import { MAX_RECEIPT_BYTES, MAX_TRANSFER_RECEIPTS } from "@/lib/player-payment/constants";

/** Keep the selected receipts visible while the player adds or removes a file. */
export function TransferReceiptPicker({
  files,
  input,
  onChange,
  onError,
}: {
  files: File[];
  input: RefObject<HTMLInputElement | null>;
  onChange: (files: File[]) => void;
  onError: (message: string) => void;
}) {
  function append(selected: File[]) {
    if (!selected.length) return;
    const next = [...files, ...selected];
    if (next.length > MAX_TRANSFER_RECEIPTS)
      return onError("Podés adjuntar hasta dos comprobantes.");
    if (next.reduce((sum, file) => sum + file.size, 0) > MAX_RECEIPT_BYTES)
      return onError("Los comprobantes deben pesar hasta 4 MB en total.");
    onChange(next);
  }
  return (
    <section className="bg-card border-border min-w-0 rounded-2xl border p-4 sm:p-6">
      <h2 className="font-semibold">Comprobantes de transferencia</h2>
      <p id="receipt-help" className="text-muted-foreground mt-1 text-sm">
        Podés sumar hasta dos transferencias para cubrir las cuotas seleccionadas. PDF,
        JPG, PNG o WebP, hasta 4 MB en total. El excedente no genera saldo a favor.
      </p>
      <ul>
        {files.map((file, index) => (
          <li
            key={index}
            className="mt-2 flex items-center justify-between gap-3 text-sm"
          >
            <span className="min-w-0 break-all">
              {index + 1}. {file.name}
            </span>
            <button
              type="button"
              className="text-primary min-h-11"
              aria-label={`Quitar comprobante ${index + 1}`}
              onClick={() => onChange(files.filter((_, i) => i !== index))}
            >
              Quitar
            </button>
          </li>
        ))}
      </ul>
      {files.length < MAX_TRANSFER_RECEIPTS && (
        <>
          <input
            ref={input}
            type="file"
            multiple={files.length === 0}
            aria-label="Archivos de comprobantes"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="sr-only"
            id="payment-receipt"
            aria-describedby="receipt-help"
            onChange={(event) => {
              const selected = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              append(selected);
            }}
          />
          <label
            htmlFor="payment-receipt"
            className="border-primary/40 bg-primary/5 text-primary mt-4 flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-center text-sm font-medium"
          >
            <Upload className="size-5 shrink-0" />
            {files.length ? "Agregar segundo comprobante" : "Cargar comprobante"}
          </label>
        </>
      )}
    </section>
  );
}
