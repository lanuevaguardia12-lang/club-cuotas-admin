import "server-only";

/** Punto de entrada del fixture para las páginas y servicios del club. */
export { APP_TEAM_NAME, LEAGUE_CACHE_TAG } from "@/lib/league/config";
export {
  withLeagueSnapshot,
  refreshLeagueFixtureCache,
} from "@/lib/league/snapshot-cache";
export { getLeagueFixtureData } from "@/lib/league/get-fixture";
export { getLeagueClubMatchesForYear } from "@/lib/league/year-matches";
export { applyLeagueFixtureScheduleOverrides } from "@/lib/league/apply-overrides";
export { getLeagueCompetitionKind } from "@/lib/league/competitions";
