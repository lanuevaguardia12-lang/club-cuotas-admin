import { join } from "node:path";
import { receiptLayoutText } from "./receipt-layout-text.mjs";
import { prepareOcrImage } from "./prepare-ocr-image.mjs";
import { createWorker, OEM, PSM } from "tesseract.js";

/** Normalize receipt pixels and read the text with the bundled OCR model. */
export async function recognizeImage(bytes) {
  let timer, worker;
  let finished = false;
  const failure = Promise.withResolvers();
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("OCR timeout")), 50_000);
  });
  async function initialize() {
    worker = await createWorker("eng", OEM.LSTM_ONLY, {
      langPath: join(process.cwd(), "node_modules/@tesseract.js-data/eng/4.0.0_best_int"),
      cacheMethod: "none",
      errorHandler: failure.reject,
    });
    if (finished) return worker.terminate();
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
  }
  try {
    const [image] = await Promise.race([
      Promise.all([prepareOcrImage(bytes), initialize()]),
      failure.promise,
      timeout,
    ]);
    const { data } = await Promise.race([
      worker.recognize(image, {}, { text: false, blocks: true }),
      failure.promise,
      timeout,
    ]);
    return receiptLayoutText(data.blocks);
  } finally {
    finished = true;
    clearTimeout(timer);
    await worker?.terminate();
  }
}
