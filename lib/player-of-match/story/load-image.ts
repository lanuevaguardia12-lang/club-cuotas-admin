export function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo cargar una imagen."));

    if (!source.startsWith("data:")) {
      image.crossOrigin = "anonymous";
    }

    image.src = source;
  });
}

export function isSafeCanvasImageSource(source: string) {
  if (source.startsWith("data:") || source.startsWith("/")) {
    return true;
  }

  try {
    return new URL(source).origin === window.location.origin;
  } catch {
    return false;
  }
}
