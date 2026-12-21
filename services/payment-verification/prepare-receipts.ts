import { createHash } from "node:crypto";
import type { ReceiptFile } from "@/types/player-payment";
import {
  MAX_RECEIPT_BYTES,
  MAX_TRANSFER_RECEIPTS,
  receiptExtension,
} from "@/lib/player-payment";

export type PreparedReceipt = Omit<ReceiptFile, "objectPath"> & {
  bytes: Uint8Array;
  extension: string;
};

/** Check file count, size, signatures and duplicates before OCR or storage. */
export async function prepareReceipts(
  form: FormData,
  method: "transferencia" | "efectivo",
) {
  const entries = form.getAll("receipt");
  const max = method === "efectivo" ? 1 : MAX_TRANSFER_RECEIPTS;
  if (!entries.length || entries.length > max)
    throw new Error(
      method === "efectivo"
        ? "El recibo de efectivo debe ser un solo archivo."
        : "Cargá uno o dos comprobantes.",
    );
  const receipts: PreparedReceipt[] = [];
  let size = 0;
  for (const file of entries) {
    if (!(file instanceof File) || !file.size)
      throw new Error("Cargá un comprobante válido.");
    size += file.size;
    if (size > MAX_RECEIPT_BYTES)
      throw new Error("Los comprobantes deben pesar hasta 4 MB en total.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { mime, extension } = receiptExtension(bytes, file.type);
    if (method === "efectivo" && mime !== "image/png")
      throw new Error("El recibo de efectivo debe generarse desde la app.");
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (receipts.some((item) => item.sha256 === sha256))
      throw new Error(
        "Este comprobante ya está adjunto. Cargá dos comprobantes distintos.",
      );
    const fileName =
      file.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 150) ||
      `comprobante.${extension}`;
    receipts.push({
      bytes,
      mimeType: mime,
      extension,
      sha256,
      fileName,
      fileSize: file.size,
    });
  }
  return receipts;
}
