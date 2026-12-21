/** Genera el PNG al tamaño solicitado sin tocar el lienzo visible de la app. */
export async function renderPlate(
  size: { width: number; height: number },
  draw: (context: CanvasRenderingContext2D) => Promise<void>,
) {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Tu navegador no pudo preparar la imagen.");
  await draw(context);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo exportar la imagen."));
    }, "image/png");
  });
}
