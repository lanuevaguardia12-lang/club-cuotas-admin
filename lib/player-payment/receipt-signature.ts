export function receiptExtension(bytes: Uint8Array, declaredMime: string) {
  let mime: string | undefined, extension: string | undefined;
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    mime = "application/pdf";
    extension = "pdf";
  } else if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    mime = "image/jpeg";
    extension = "jpg";
  } else if ([137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n)) {
    mime = "image/png";
    extension = "png";
  } else if (
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    mime = "image/webp";
    extension = "webp";
  }
  if (!mime || mime !== declaredMime)
    throw new Error(
      "El comprobante debe ser un PDF o una imagen JPG, PNG o WebP válida.",
    );
  return { mime, extension: extension! };
}
