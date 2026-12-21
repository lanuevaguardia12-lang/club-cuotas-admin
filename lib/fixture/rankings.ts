import {
  type LeagueFixtureData,
  type LeagueScorerRow,
  type LeagueStandingRow,
} from "@/types/fixture";
import { type RankingShareRow } from "@/lib/fixture-plates/ranking/rows";
import { areSameFixtureTeam } from "@/lib/fixture/team-form";
import { APP_TEAM_NAME } from "@/lib/fixture/team";

export interface LeastBeatenRow {
  goalsAgainst: number;
  goalDifference: number;
  played: number;
  rank: number;
  teamName: string;
}

export function getTournamentSubtitle(data: LeagueFixtureData) {
  return [data.selectedTournamentName, data.selectedCategoryName]
    .filter(Boolean)
    .join(" / ");
}

export function getScorerShareRows(rows: LeagueScorerRow[]): RankingShareRow[] {
  return rows.map((row, index) => ({
    highlight: areSameFixtureTeam(row.teamName, APP_TEAM_NAME),
    id: `${row.playerName}-${row.teamName}`,
    position: index + 1,
    primary: row.playerName,
    secondary: row.teamName,
    value: row.goals,
  }));
}

/** Ordena la valla por goles recibidos y desempata por partidos, diferencia de gol y nombre. */
export function getLeastBeatenRows(rows: LeagueStandingRow[]): LeastBeatenRow[] {
  const playedRows = rows.filter((row) => row.played > 0);
  const sourceRows = playedRows.length > 0 ? playedRows : rows;

  return [...sourceRows]
    .sort(
      (left, right) =>
        left.goalsAgainst - right.goalsAgainst ||
        right.played - left.played ||
        right.goalDifference - left.goalDifference ||
        left.teamName.localeCompare(right.teamName, "es-AR"),
    )
    .map((row, index) => ({
      goalsAgainst: row.goalsAgainst,
      goalDifference: row.goalDifference,
      played: row.played,
      rank: index + 1,
      teamName: row.teamName,
    }));
}

export function getLeastBeatenShareRows(rows: LeastBeatenRow[]): RankingShareRow[] {
  return rows.map((row) => ({
    highlight: areSameFixtureTeam(row.teamName, APP_TEAM_NAME),
    id: row.teamName,
    position: row.rank,
    primary: row.teamName,
    value: row.goalsAgainst,
  }));
}
