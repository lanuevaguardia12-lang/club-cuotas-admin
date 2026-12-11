/** Extract the standalone ARS amount. Account numbers and amounts inside adverts are ignored. */
export function parseTransferAmount(text: string): number | null {
  const lines = text
    .normalize("NFKC")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim());
  if (
    !/\b(?:transferiste|transferencia|transferido)\b/i.test(text) ||
    /\b(?:pendiente|rechazada|cancelada|programada|d[oó]lares|USD)\b|U\$S|US\$/i.test(
      text,
    )
  )
    return null;

  const amounts: number[] = [];
  for (const line of lines) {
    const match =
      /^(?:(?:importe|monto)(?: transferido)?\s*:?\s*)?(?:ARS\s*)?\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?\s*(?:ARS)?$/i.exec(
        line,
      );
    if (!match) continue;
    const cents = Number(match[1].replace(/\./g, "")) * 100 + Number(match[2] ?? 0);
    if (!Number.isSafeInteger(cents) || cents <= 0) return null;
    amounts.push(cents);
  }
  return amounts.length === 1 ? amounts[0] : null;
}
