import { type LeagueFixtureMatch, type LeagueCompetitionKind } from "@/types/fixture";
import { getCompetitionStageLabel } from "@/lib/league-competition-label";

export function formatPlateDate(date: Date) {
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

export function formatCompetition(match: LeagueFixtureMatch) {
  const stage = getCompetitionStageLabel(match.competitionName, match.categoryName);
  if (stage) return stage.toLocaleUpperCase("es-AR");
  const labels: Record<LeagueCompetitionKind, string> = {
    cup: "COPA",
    friendly: "AMISTOSO",
    league: "LIGA",
  };

  return labels[match.competitionKind] ?? "PARTIDO";
}
