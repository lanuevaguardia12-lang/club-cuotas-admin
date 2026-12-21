export function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo cargar una imagen."));

    if (source.startsWith("http://") || source.startsWith("https://")) {
      image.crossOrigin = "anonymous";
    }

    image.src = source;
  });
}
