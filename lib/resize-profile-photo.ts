import { MAX_PROFILE_PHOTO_DATA_URL_LENGTH } from "@/lib/profile-photo";

import type { Framing } from "@/lib/players/photo-framing";

export async function openProfilePhoto(file: File) {
  if (file.size > 30 * 1024 * 1024) throw new Error("La foto supera los 30 MB.");
  const heic = /\.(heic|heif)$/i.test(file.name) || /^image\/hei[cf]$/i.test(file.type);
  if (!heic && !/^image\/(png|jpeg|webp)$/i.test(file.type)) {
    throw new Error("Elegí una foto JPG, PNG, WebP, HEIC o HEIF.");
  }

  const decode = async (blob: Blob) => {
    const image = new Image();
    const url = URL.createObjectURL(blob);
    try {
      image.src = url;
      await image.decode();
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  try {
    return await decode(file);
  } catch {
    if (!heic) throw new Error("No se pudo abrir la foto. Probá con otro archivo.");
    // Safari suele abrir HEIC directamente. El resto lo convierte en el dispositivo.
    const { heicTo } = await import("heic-to");
    return decode(await heicTo({ blob: file, type: "image/png" }));
  }
}

// Desplazamientos en fracciones del lado del cuadro, independientes de la pantalla.
export function photoRect(width: number, height: number, framing: Framing) {
  const scale = framing.zoom / Math.max(width, height);
  const w = width * scale;
  const h = height * scale;
  const limit = (offset: number, dimension: number) => {
    const max = (1 + dimension) / 2 - Math.min(dimension, 1) * 0.25;
    return Math.min(max, Math.max(-max, offset));
  };
  const x = limit(framing.x, w);
  const y = limit(framing.y, h);
  return { left: (1 - w) / 2 + x, top: (1 - h) / 2 + y, w, h, x, y };
}

export function drawProfilePhoto(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  framing: Framing,
) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas no disponible.");
  const size = canvas.width;
  const { left, top, w, h } = photoRect(image.naturalWidth, image.naturalHeight, framing);
  context.clearRect(0, 0, size, size);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, left * size, top * size, w * size, h * size);
}

export function resizeProfilePhoto(image: HTMLImageElement, framing: Framing) {
  const canvas = document.createElement("canvas");
  for (const size of [512, 448, 384, 320, 256, 192, 128]) {
    canvas.width = canvas.height = size;
    drawProfilePhoto(canvas, image, framing);
    for (const quality of [0.88, 0.78]) {
      const photo = canvas.toDataURL("image/webp", quality);
      if (
        photo.length <= MAX_PROFILE_PHOTO_DATA_URL_LENGTH &&
        /^data:image\/(webp|png);base64,/.test(photo)
      ) {
        return photo;
      }
    }
  }
  throw new Error("La foto es demasiado grande.");
}
