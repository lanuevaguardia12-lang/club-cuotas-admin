import "server-only";
import { logServerError } from "@/lib/log-server-error";
import { type GetLeagueFixtureDataInput, type LeagueSnapshot } from "@/lib/league/types";
import { type LeagueFixtureData } from "@/types/fixture";
import { readLeagueSnapshot } from "@/lib/league/snapshot-cache";
import { selectCompetition, parseRequestedYear } from "@/lib/league/select-competition";
import {
  getTournamentYear,
  getLeagueCompetitionKind,
  getAvailableYears,
} from "@/lib/league/competitions";
import { DEFAULT_YEAR, buildFixtureUrl, LEAGUE_FOOTBALL_URL } from "@/lib/league/config";
import { updateMatchDateStatus } from "@/lib/league/schedule";
import { getLeagueCompetitionMatchesForYear } from "@/lib/league/year-matches";
import { buildNextMatches, buildLastMatches } from "@/lib/league/match-lists";
import { buildScorerRows } from "@/lib/league/scorers";
import { FALLBACK_TOURNAMENTS } from "@/lib/league/fallback-tournaments";

/** Arma las pestañas y los resúmenes anuales a partir de una sola lectura de la liga. */
export async function getLeagueFixtureData(
  input: GetLeagueFixtureDataInput = {},
): Promise<LeagueFixtureData> {
  let snapshot: LeagueSnapshot;

  try {
    snapshot = await readLeagueSnapshot();
  } catch (error) {
    return buildUnavailableLeagueFixture(input, error);
  }

  const fetchedAt = snapshot.fetchedAt;
  const selected = selectCompetition(snapshot, input);
  const selectedYear = getTournamentYear(selected.tournament.name) ?? DEFAULT_YEAR;
  const sourceUrl = buildFixtureUrl(selected.category.id, selected.tournament.id);
  const selectedCompetitionKind = getLeagueCompetitionKind(
    selected.tournament.name,
    selected.category.name,
  );

  try {
    const competition = snapshot.competitions.find(
      (item) =>
        item.tournament.id === selected.tournament.id &&
        item.category.id === selected.category.id,
    );
    const standings = competition?.standings ?? [];
    const rounds = (competition?.rounds ?? []).map((round) => ({
      ...round,
      matches: round.matches.map(updateMatchDateStatus),
    }));
    const matches = rounds.flatMap((round) => round.matches);
    const clubMatches = matches.filter((match) => match.isClubMatch);
    let allCompetitionMatches: LeagueFixtureData["matches"] = [];
    try {
      allCompetitionMatches = getLeagueCompetitionMatchesForYear(snapshot, selectedYear);
    } catch (error) {
      // El torneo elegido sigue disponible si otra competencia tiene datos inválidos.
      logServerError("league.year_matches_failed", error);
    }
    const allClubMatches = allCompetitionMatches.filter(
      (match) => match.isClubMatch && !match.involvesBye,
    );
    const globalClubMatches = allClubMatches.length > 0 ? allClubMatches : clubMatches;
    const globalCompetitionMatches =
      allCompetitionMatches.length > 0 ? allCompetitionMatches : matches;
    const nextMatches = buildNextMatches(globalClubMatches);
    const lastMatches = buildLastMatches(globalClubMatches);
    const scorers = buildScorerRows(matches);

    return {
      availableYears: snapshot.availableYears,
      selectedCompetitionKey: `${selected.tournament.id}:${selected.category.id}`,
      selectedCompetitionKind,
      selectedYear,
      selectedTournamentId: selected.tournament.id,
      selectedCategoryId: selected.category.id,
      selectedTournamentName: selected.tournament.name,
      selectedCategoryName: selected.category.name,
      tournaments: snapshot.tournaments,
      standings,
      matches,
      rounds,
      clubStanding: standings.find((row) => row.isClub),
      allCompetitionMatches: globalCompetitionMatches,
      allClubMatches: globalClubMatches,
      clubMatches,
      nextMatches,
      lastMatches,
      scorers,
      source: {
        provider: "liga-country-sur",
        status: snapshot.refreshError
          ? "error"
          : standings.length > 0 || matches.length > 0
            ? "ready"
            : "empty",
        fetchedAt,
        sourceUrl,
        cachedAt: fetchedAt,
        revalidateSeconds: 0,
        message:
          snapshot.refreshError ??
          (standings.length > 0 || matches.length > 0
            ? "Datos leidos desde Liga Country Sur."
            : "La liga no devolvio datos para este torneo y categoria."),
      },
    };
  } catch (error) {
    return {
      availableYears: snapshot.availableYears,
      selectedCompetitionKey: `${selected.tournament.id}:${selected.category.id}`,
      selectedCompetitionKind,
      selectedYear,
      selectedTournamentId: selected.tournament.id,
      selectedCategoryId: selected.category.id,
      selectedTournamentName: selected.tournament.name,
      selectedCategoryName: selected.category.name,
      tournaments: snapshot.tournaments,
      standings: [],
      matches: [],
      rounds: [],
      allCompetitionMatches: [],
      allClubMatches: [],
      clubMatches: [],
      nextMatches: [],
      lastMatches: [],
      scorers: [],
      source: {
        provider: "liga-country-sur",
        status: "error",
        fetchedAt,
        sourceUrl,
        cachedAt: fetchedAt,
        revalidateSeconds: 0,
        message:
          error instanceof Error
            ? error.message
            : "No se pudo leer el fixture de Liga Country Sur.",
      },
    };
  }
}

function buildUnavailableLeagueFixture(
  input: GetLeagueFixtureDataInput,
  error: unknown,
): LeagueFixtureData {
  const selected = selectCompetition(
    { tournaments: FALLBACK_TOURNAMENTS, competitions: [] },
    input,
  );
  const fetchedAt = new Date().toISOString();

  return {
    availableYears: getAvailableYears(FALLBACK_TOURNAMENTS),
    selectedCompetitionKey: `${selected.tournament.id}:${selected.category.id}`,
    selectedCompetitionKind: getLeagueCompetitionKind(
      selected.tournament.name,
      selected.category.name,
    ),
    selectedYear: parseRequestedYear(input.year) ?? DEFAULT_YEAR,
    selectedTournamentId: selected.tournament.id,
    selectedCategoryId: selected.category.id,
    selectedTournamentName: selected.tournament.name,
    selectedCategoryName: selected.category.name,
    tournaments: FALLBACK_TOURNAMENTS,
    standings: [],
    matches: [],
    rounds: [],
    allCompetitionMatches: [],
    allClubMatches: [],
    clubMatches: [],
    nextMatches: [],
    lastMatches: [],
    scorers: [],
    source: {
      provider: "liga-country-sur",
      status: "error",
      fetchedAt,
      cachedAt: fetchedAt,
      sourceUrl: LEAGUE_FOOTBALL_URL,
      revalidateSeconds: 0,
      message: error instanceof Error ? error.message : "No se pudo leer la liga.",
    },
  };
}
