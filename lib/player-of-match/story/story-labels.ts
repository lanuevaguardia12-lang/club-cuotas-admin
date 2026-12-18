import { getCompetitionStageLabel } from "@/lib/league-competition-label";
import {
  type PlayerOfMatchMatch,
  type PlayerOfMatchResult,
} from "@/types/player-of-match";

export function getOrderedPodium(results: PlayerOfMatchResult[]) {
  return [
    results.find((result) => result.rank === 1),
    results.find((result) => result.rank === 2),
    results.find((result) => result.rank === 3),
  ];
}

export function formatStoryDate(value: string) {
  const date = parseStoryDate(value);

  if (!date) {
    return value || "Fecha a definir";
  }

  return formatPlateDate(date);
}

function formatPlateDate(date: Date) {
  const formatterOptions = {
    timeZone: "America/Argentina/Buenos_Aires",
  } satisfies Intl.DateTimeFormatOptions;
  const day = new Intl.DateTimeFormat("es-AR", {
    ...formatterOptions,
    day: "numeric",
  }).format(date);
  const month = new Intl.DateTimeFormat("es-AR", {
    ...formatterOptions,
    month: "long",
  })
    .format(date)
    .toLocaleUpperCase("es-AR");
  const year = new Intl.DateTimeFormat("es-AR", {
    ...formatterOptions,
    year: "numeric",
  }).format(date);

  return `${day} ${month} ${year}`;
}

function parseStoryDate(value: string) {
  if (!value) {
    return undefined;
  }

  const date = value.includes("T") ? new Date(value) : new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function formatCompetition(match: PlayerOfMatchMatch) {
  const stage = getCompetitionStageLabel(match.sourceLabel ?? "");
  if (stage) return stage.toUpperCase();
  const labels: Record<PlayerOfMatchMatch["sourceType"], string> = {
    cup: "COPA",
    friendly: "AMISTOSO",
    league: "LIGA",
  };

  return labels[match.sourceType] ?? "PARTIDO";
}
