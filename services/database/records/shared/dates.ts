import "server-only";
import { parseDate } from "@/services/database/record-dates";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";

export function parseClubDateTime(value: string) {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  const isoDateTime = trimmed.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::\d{2})?)?/,
  );

  if (isoDateTime) {
    const [, year, month, day, hour, minute] = isoDateTime;
    const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;

    return hour && minute ? `${date}T${hour.padStart(2, "0")}:${minute}` : date;
  }

  const match = trimmed.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::\d{2})?)?/,
  );

  if (match) {
    const [, day, month, rawYear, hour, minute] = match;
    const year = rawYear.length === 2 ? `20${rawYear}` : rawYear;
    const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;

    return hour && minute ? `${date}T${hour.padStart(2, "0")}:${minute}` : date;
  }

  return parseDate(value);
}

export function getPeriodFromDate(value?: string) {
  if (!value) {
    return undefined;
  }

  const normalized = parseClubDateTime(value);

  if (!normalized) {
    return undefined;
  }

  const date = new Date(normalized.includes("T") ? normalized : `${normalized}T00:00:00`);

  return Number.isNaN(date.getTime()) ? undefined : getCurrentPeriod(date);
}

export function formatClubFormTimestamp(date: Date) {
  const day = String(date.getDate());
  const month = String(date.getMonth() + 1);
  const year = String(date.getFullYear());
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

export function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}
