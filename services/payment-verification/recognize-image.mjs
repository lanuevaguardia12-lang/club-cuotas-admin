import { join } from "node:path";
import sharp from "sharp";
import { createWorker, OEM, PSM } from "tesseract.js";

/** Normalize receipt pixels and read the text with the bundled OCR model. */
export async function recognizeImage(bytes) {
  const image = await sharp(bytes, { limitInputPixels: 24_000_000, failOn: "error" })
    .rotate()
    .resize({ width: 1600, height: 2400, fit: "inside" })
    .grayscale()
    .png()
    .toBuffer();
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    langPath: join(process.cwd(), "node_modules/@tesseract.js-data/eng/4.0.0_best_int"),
    cacheMethod: "none",
    errorHandler: () => {}, // The pending recognize/load promise reports the failure.
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
