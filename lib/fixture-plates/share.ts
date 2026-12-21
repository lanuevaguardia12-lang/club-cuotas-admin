/** Usa el menú nativo si admite PNG. Los demás navegadores descargan el archivo. */
export async function sharePlate(file: File, metadata: { text: string; title: string }) {
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], ...metadata });
    return "shared";
  }
  downloadBlob(file, file.name);
  return "downloaded";
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function isShareAbort(error: unknown) {
  return (
    error instanceof Error &&
    (error.name === "AbortError" || error.message.toLowerCase().includes("abort"))
  );
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
