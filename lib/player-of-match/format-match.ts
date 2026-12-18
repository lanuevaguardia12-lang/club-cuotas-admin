import { type PlayerOfMatchResult } from "@/types/player-of-match";

export function formatDate(value: string) {
  const hasTime = value.includes("T") || value.includes(" ");
  const date = parseMatchDate(value);

  if (!date) {
    return value;
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    hour: hasTime ? "2-digit" : undefined,
    minute: hasTime ? "2-digit" : undefined,
    month: "long",
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
  }).format(date);
}

export function parseMatchDate(value: string) {
  if (!value) {
    return undefined;
  }

  const normalized = value.includes("T")
    ? value
    : value.includes(" ")
      ? value.replace(" ", "T")
      : `${value}T00:00:00-03:00`;
  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function toDateTimeLocalValue(value: string) {
  if (!value) {
    return "";
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) {
    return value.slice(0, 16);
  }

  return `${value.slice(0, 10)}T00:00`;
}

export function formatDateTime(value: string) {
  const date = value.includes("T") ? new Date(value) : new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "long",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(date);
}

export function formatPercent(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
    style: "percent",
  }).format(value);
}

export function formatResultScore(result: PlayerOfMatchResult) {
  const pointsLabel = result.points === 1 ? "punto" : "puntos";
  const votesLabel = result.votes === 1 ? "voto" : "votos";

  return `${result.points} ${pointsLabel} (${result.votes} ${votesLabel})`;
}
