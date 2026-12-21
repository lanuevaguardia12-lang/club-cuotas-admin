import { type LeagueFixtureMatch } from "@/types/fixture";
import { getCompetitionStageLabel } from "@/lib/league-competition-label";
import { formatPlateDate } from "@/lib/fixture-plates/labels";

export function formatConvocationMatchMeta(match: LeagueFixtureMatch) {
  return [formatCompetition(match), formatMatchDate(match), match.time]
    .filter(Boolean)
    .join(" / ");
}

function formatCompetition(match: LeagueFixtureMatch) {
  const stage = getCompetitionStageLabel(match.competitionName, match.categoryName);
  if (stage) return stage.toUpperCase();
  const labels: Record<LeagueFixtureMatch["competitionKind"], string> = {
    cup: "COPA",
    friendly: "AMISTOSO",
    league: "LIGA",
  };

  return labels[match.competitionKind];
}

function formatMatchDate(match: LeagueFixtureMatch) {
  const value = match.dateIso || match.roundDate;
  const date = value ? parseDate(value) : undefined;

  if (!date) {
    return value || "Fecha a definir";
  }

  return formatPlateDate(date);
}

export function toDateTimeLocalValue(match: LeagueFixtureMatch) {
  const date = match.dateIso ?? new Date().toISOString().slice(0, 10);
  const timeMatch = /^(\d{1,2}):(\d{2})/.exec(match.time);
  const time = timeMatch ? `${timeMatch[1].padStart(2, "0")}:${timeMatch[2]}` : "12:00";

  return `${date}T${time}`;
}

function parseDate(value: string) {
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (isoMatch) {
    return new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3]),
      12,
    );
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}
