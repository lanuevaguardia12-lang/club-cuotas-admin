import "server-only";

export const LEAGUE_BASE_URL = "https://ligacountrysur.com.ar";

export const LEAGUE_FOOTBALL_URL = `${LEAGUE_BASE_URL}/futbol`;

export const DEFAULT_TOURNAMENT_ID = "329";

export const DEFAULT_CATEGORY_ID = "4314";

export const DEFAULT_YEAR = 2026;

export const MIN_TOURNAMENT_YEAR = 2025;

export const SOURCE_TEAM_NAME = "Barrio Dorrego";

export { APP_TEAM_NAME } from "@/lib/fixture/team";

export const LEAGUE_CACHE_TAG = "league-fixture:snapshot";

export function buildFixtureUrl(categoryId: string, tournamentId: string) {
  return `${LEAGUE_BASE_URL}/liga/tabla-resultados-alt/${categoryId}/${tournamentId}`;
}
