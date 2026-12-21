import { type LeagueStandingRow } from "@/types/fixture";
import { areSameFixtureTeam } from "@/lib/fixture/team-form";
import { formatOrdinal } from "@/lib/fixture/position";

export function getTeamPositionLabel(rows: LeagueStandingRow[], teamName: string) {
  const row = rows.find((item) => areSameFixtureTeam(item.teamName, teamName));

  return row ? `${formatOrdinal(row.position)} puesto` : "Sin posicion";
}
