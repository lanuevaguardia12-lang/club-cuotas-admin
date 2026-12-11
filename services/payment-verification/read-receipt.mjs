import { recognizeImage } from "./recognize-image.mjs";
import { readPdfReceipt } from "./read-pdf-receipt.mjs";

/** Select the reader for the MIME type verified during upload. */
export async function readReceipt(bytes, mime) {
  return mime === "application/pdf" ? readPdfReceipt(bytes) : recognizeImage(bytes);
}
