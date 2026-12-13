import sharp from "sharp";

/** Resize receipts and encode a single grayscale channel for OCR. */
export async function prepareOcrImage(bytes) {
  const source = sharp(bytes, { limitInputPixels: 24_000_000, failOn: "error" });
  const { width, height } = await source.metadata();
  // Tall phone screenshots retain readable digits at 1600 px.
  const maxHeight = height > 2400 && height > 2 * width ? 1600 : 2400;
  return source
    .rotate()
    .resize({ width: 1600, height: maxHeight, fit: "inside" })
    .toColourspace("b-w")
    .png({ compressionLevel: 1 })
    .toBuffer();
}
