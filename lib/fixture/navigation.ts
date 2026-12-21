import { type LeagueFixtureData } from "@/types/fixture";

export type FixtureTab = "resumen" | "posiciones" | "goleadores" | "valla" | "fixture";

export function normalizeFixtureTab(value?: string): FixtureTab {
  return value === "posiciones" ||
    value === "goleadores" ||
    value === "valla" ||
    value === "fixture"
    ? value
    : "resumen";
}

export function buildFixtureHref(
  data: LeagueFixtureData,
  tab: FixtureTab,
  roundKeys: string[],
  teams: string[],
) {
  const params = new URLSearchParams({
    competition: data.selectedCompetitionKey,
    tab,
    year: String(data.selectedYear),
  });
  roundKeys.forEach((round) => params.append("round", round));
  teams.forEach((team) => params.append("team", team));

  return `/fixture?${params.toString()}`;
}
