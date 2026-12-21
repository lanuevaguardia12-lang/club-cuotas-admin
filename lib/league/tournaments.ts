import "server-only";
import { fetchLeagueHtml } from "@/lib/league/http";
import { LEAGUE_FOOTBALL_URL, MIN_TOURNAMENT_YEAR } from "@/lib/league/config";
import {
  getAvailableYears,
  sortTournaments,
  getTournamentYear,
} from "@/lib/league/competitions";
import { type LeagueTournamentOption, type LeagueCategoryOption } from "@/types/fixture";
import {
  normalizeWhitespace,
  decodeHtml,
  stripTags,
  removeAccents,
} from "@/lib/league/html";
import { FALLBACK_TOURNAMENTS } from "@/lib/league/fallback-tournaments";
import { type LeagueRawCategory } from "@/lib/league/types";

export async function loadLeagueMetadata() {
  const html = await fetchLeagueHtml(LEAGUE_FOOTBALL_URL);
  const tournaments = parseTournamentOptions(html);

  if (tournaments.length === 0) {
    throw new Error("La liga no devolvio el listado de torneos.");
  }

  return { tournaments, availableYears: getAvailableYears(tournaments) };
}

function parseTournamentOptions(html: string): LeagueTournamentOption[] {
  const options = parseLeagueSelectOptions(html);
  const categoriesByTournament = parseLeagueCategoriesByTournament(html);

  return options
    .map((option) => {
      const categories = (categoriesByTournament[option.id] ?? [])
        .filter(isRelevantCategory)
        .map((category): LeagueCategoryOption => {
          const categoryName = normalizeWhitespace(
            category.categoria?.name ?? category.name ?? `Categoria ${category.id}`,
          );

          return {
            id: String(category.id),
            name: categoryName,
            tournamentId: String(category.torneo_id ?? option.id),
          };
        });

      return {
        ...option,
        categories,
      };
    })
    .filter(
      (tournament) => isRelevantTournament(tournament) && tournament.categories.length,
    )
    .sort(sortTournaments);
}

function parseLeagueSelectOptions(html: string) {
  const selectMatch = /<select[^>]*id=["']la_torneo["'][^>]*>([\s\S]*?)<\/select>/i.exec(
    html,
  );

  if (!selectMatch) {
    return FALLBACK_TOURNAMENTS.map(({ id, name }) => ({ id, name }));
  }

  return [
    ...selectMatch[1].matchAll(
      /<option[^>]*value=["']([^"']+)["'][^>]*>([\s\S]*?)<\/option>/gi,
    ),
  ]
    .map((match) => ({
      id: match[1],
      name: normalizeWhitespace(decodeHtml(stripTags(match[2]))),
    }))
    .filter((option) => option.id && option.name);
}

function parseLeagueCategoriesByTournament(html: string) {
  const marker = "var campeonatosXTorneo";
  const markerIndex = html.indexOf(marker);

  if (markerIndex < 0) {
    return {};
  }

  const jsonStart = html.indexOf("{", markerIndex);
  const semicolonIndex = html.indexOf("\n    ;", jsonStart);
  const jsonEnd =
    semicolonIndex >= 0
      ? semicolonIndex
      : html.indexOf(";\n\n    var selTorneo", jsonStart);

  if (jsonStart < 0 || jsonEnd < 0) {
    return {};
  }

  try {
    return JSON.parse(html.slice(jsonStart, jsonEnd).trim()) as Record<
      string,
      LeagueRawCategory[]
    >;
  } catch {
    return {};
  }
}

function isRelevantTournament(tournament: { name: string }) {
  const year = getTournamentYear(tournament.name);

  return Boolean(year && year >= MIN_TOURNAMENT_YEAR);
}

function isRelevantCategory(category: LeagueRawCategory) {
  const sport = normalizeWhitespace(category.deporte?.name ?? "");
  const tournamentName = normalizeWhitespace(category.torneo?.name ?? "");
  const categoryName = normalizeWhitespace(
    category.categoria?.name ?? category.name ?? "",
  );
  const normalizedCategory = removeAccents(categoryName).toLowerCase();
  const normalizedTournament = removeAccents(tournamentName).toLowerCase();

  return (
    /futbol mayores/i.test(sport) &&
    /^(?:primera\b|(?:play\s*off|semifinal|final)\s+primera\b|promocion\s+[abc]\s*[-–—/]\s*[abc]\b)/i.test(
      normalizedCategory,
    ) &&
    !/femenino|junior|master|senior|super master/i.test(normalizedCategory) &&
    !/menores/i.test(normalizedTournament)
  );
}
