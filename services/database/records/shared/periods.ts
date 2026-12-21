import "server-only";
import { normalizeText } from "@/services/database/record-fields";
import { parseDate } from "@/services/database/record-dates";
import { getPeriodFromDate } from "@/services/database/records/shared/dates";
import { DataServiceError } from "@/services/data-service-error";

export function monthNameToNumber(value: string) {
  const month = normalizeText(value);

  if (/^\d{1,2}$/.test(month)) {
    const parsed = Number(month);

    return parsed >= 1 && parsed <= 12 ? parsed : undefined;
  }

  const months = [
    ["enero", "ene", "january", "jan"],
    ["febrero", "feb", "february"],
    ["marzo", "mar", "march"],
    ["abril", "abr", "april", "apr"],
    ["mayo", "may"],
    ["junio", "jun", "june"],
    ["julio", "jul", "july"],
    ["agosto", "ago", "august", "aug"],
    ["septiembre", "setiembre", "sep", "september"],
    ["octubre", "oct", "october"],
    ["noviembre", "nov", "november"],
    ["diciembre", "dic", "december", "dec"],
  ];
  const index = months.findIndex((aliases) =>
    aliases.some((candidate) => month.startsWith(candidate)),
  );

  return index >= 0 ? index + 1 : undefined;
}

/** Acepta meses en castellano, fechas y números de serie de los archivos históricos. */
export function normalizePeriod(value: string) {
  const trimmed = String(value ?? "").trim();

  if (!trimmed) {
    return undefined;
  }

  const exactPeriod = trimmed.match(/^(\d{4})[-/](\d{1,2})$/);

  if (exactPeriod) {
    const [, year, month] = exactPeriod;

    return `${year}-${month.padStart(2, "0")}`;
  }

  const isoDatePeriod = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

  if (isoDatePeriod) {
    const [, year, month] = isoDatePeriod;

    return `${year}-${month.padStart(2, "0")}`;
  }

  const numericDatePeriod = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);

  if (numericDatePeriod) {
    const [, first, second, rawYear] = numericDatePeriod;
    const firstNumber = Number(first);
    const secondNumber = Number(second);
    const year = normalizeYear(rawYear);
    const month = firstNumber > 12 || secondNumber > 1 ? secondNumber : firstNumber;

    if (year && month >= 1 && month <= 12) {
      return `${year}-${String(month).padStart(2, "0")}`;
    }
  }

  const monthYear = trimmed.match(/^(\d{1,2})[-/](\d{4})$/);

  if (monthYear) {
    const [, month, year] = monthYear;

    return `${year}-${month.padStart(2, "0")}`;
  }

  const normalized = normalizeText(trimmed)
    .replace(/\bde\b/g, " ")
    .replace(/[.,/_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const namedMonth = normalized.match(
    /(?:^|\s)([a-z]+)\.?\s+(\d{2,4})(?:\s|$)|(?:^|\s)(\d{2,4})\s+([a-z]+)\.?(?:\s|$)/,
  );

  if (namedMonth) {
    const rawMonth = namedMonth[1] ?? namedMonth[4] ?? "";
    const rawYear = namedMonth[2] ?? namedMonth[3] ?? "";
    const month = monthNameToNumber(rawMonth);
    const year = normalizeYear(rawYear);

    if (month && year) {
      return `${year}-${String(month).padStart(2, "0")}`;
    }
  }

  const numericSerial = Number(trimmed);

  if (/^\d+(\.\d+)?$/.test(trimmed) && numericSerial > 20000 && numericSerial < 80000) {
    const serialDate = new Date(Date.UTC(1899, 11, 30 + Math.floor(numericSerial)));

    return `${serialDate.getUTCFullYear()}-${String(serialDate.getUTCMonth() + 1).padStart(2, "0")}`;
  }

  const parsedDate = parseDate(trimmed);

  return getPeriodFromDate(parsedDate);
}

function normalizeYear(value: string) {
  if (!/^\d{2,4}$/.test(value)) {
    return undefined;
  }

  return value.length === 2 ? `20${value}` : value;
}

export function assertValidPeriod(period: string) {
  if (!/^\d{4}-\d{2}$/.test(period)) {
    throw new DataServiceError(
      "El periodo debe tener formato AAAA-MM.",
      "CONFIGURATION_ERROR",
    );
  }
}
