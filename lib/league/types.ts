import {
  type LeagueStandingRow,
  type LeagueFixtureRound,
  type LeagueTournamentOption,
  type LeagueCategoryOption,
} from "@/types/fixture";

export interface LeagueSnapshotCompetition extends LeagueCompetitionTarget {
  standings: LeagueStandingRow[];
  rounds: LeagueFixtureRound[];
}

export interface LeagueSnapshot {
  fetchedAt: string;
  tournaments: LeagueTournamentOption[];
  availableYears: number[];
  competitions: LeagueSnapshotCompetition[];
  unavailableCompetitionKeys?: string[];
  refreshError?: string;
}

export interface GetLeagueFixtureDataInput {
  competition?: string;
  tournamentId?: string;
  categoryId?: string;
  year?: string;
}

export interface LeagueRawCategory {
  id?: string | number;
  torneo_id?: string | number;
  name?: string;
  deporte?: {
    name?: string;
  };
  categoria?: {
    name?: string;
  };
  torneo?: {
    name?: string;
  };
}

export interface LeagueCompetitionTarget {
  tournament: Pick<LeagueTournamentOption, "id" | "name">;
  category: LeagueCategoryOption;
}

export interface GetLeagueClubMatchesOptions {
  targetLimit?: number;
}
