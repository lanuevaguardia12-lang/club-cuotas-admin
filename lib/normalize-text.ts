export function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function normalizeHeader(header: string) {
  return normalizeText(header)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}
