import { type LeagueFixtureMatch } from "@/types/fixture";
import { formatPlateDate } from "@/lib/fixture-plates/labels";

export function formatMatchDate(match: LeagueFixtureMatch) {
  if (match.dateIso) {
    const date = new Date(`${match.dateIso}T12:00:00-03:00`);

    if (!Number.isNaN(date.getTime())) {
      return formatPlateDate(date);
    }
  }

  return match.roundDate || "Fecha a definir";
}
