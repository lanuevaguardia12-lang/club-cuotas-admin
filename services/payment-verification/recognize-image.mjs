import { join } from "node:path";
import { receiptLayoutText } from "./receipt-layout-text.mjs";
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
  let timer, worker;
  let finished = false;
  const failure = Promise.withResolvers();
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("OCR timeout")), 50_000);
  });
  async function recognize() {
    worker = await createWorker("eng", OEM.LSTM_ONLY, {
      langPath: join(process.cwd(), "node_modules/@tesseract.js-data/eng/4.0.0_best_int"),
      cacheMethod: "none",
      errorHandler: failure.reject,
    });
    if (finished) return worker.terminate();
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
    return receiptLayoutText(data.blocks);
  }
  try {
    return await Promise.race([recognize(), failure.promise, timeout]);
  } finally {
    finished = true;
    clearTimeout(timer);
    await worker?.terminate();
  }
}
