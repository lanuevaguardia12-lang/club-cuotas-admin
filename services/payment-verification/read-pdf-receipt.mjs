import { createCanvas } from "@napi-rs/canvas";
import { recognizeImage } from "./recognize-image.mjs";

/** Extract a single receipt page, rendering scanned PDFs for local OCR. */
export async function readPdfReceipt(bytes) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: Uint8Array.from(bytes),
    isEvalSupported: false,
    useSystemFonts: true,
    maxImageSize: 24_000_000,
    useWorkerFetch: false,
  });
  try {
    const document = await task.promise;
    if (document.numPages !== 1) throw new Error("Expected one transfer receipt");
    const page = await document.getPage(1);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : ""))
      .join("");
    if (/\$\s*\d/.test(text)) return text;
    const original = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: Math.min(3, 2000 / Math.max(original.width, original.height)),
    });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvasContext: canvas.getContext("2d"), viewport, canvas })
      .promise;
    return await recognizeImage(canvas.toBuffer("image/png"));
  } finally {
    await task.destroy();
  }
}
