import { type LeagueStandingRow } from "@/types/fixture";

export function getTeamPositionLabel(rows: LeagueStandingRow[], teamName: string) {
  const row = rows.find((item) => item.teamName === teamName);

  return row ? `${formatOrdinal(row.position)} puesto` : "Sin posición";
}

export function formatOrdinal(value: number) {
  if (value === 1) {
    return "1er";
  }

  if (value === 2) {
    return "2do";
  }

  if (value === 3) {
    return "3er";
  }

  return `${value}to`;
}
