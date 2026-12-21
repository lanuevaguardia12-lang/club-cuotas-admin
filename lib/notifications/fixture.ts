import "server-only";
import type { IDataService } from "@/services/IDataService";
import type { LeagueFixtureMatch } from "@/types/fixture";
import {
  APP_TEAM_NAME,
  getLeagueFixtureData,
  applyLeagueFixtureScheduleOverrides,
} from "@/lib/league-fixture";
import { logServerError } from "@/lib/log-server-error";

export function getRivalName(match: LeagueFixtureMatch) {
  return match.localTeam === APP_TEAM_NAME ? match.visitorTeam : match.localTeam;
}

export async function getFixtureDataWithOverrides(dataService: IDataService) {
  const [fixture, overrides] = await Promise.all([
    getLeagueFixtureData(),
    dataService.getFixtureMatchScheduleOverrides().catch((error) => {
      logServerError("team.schedule_overrides_failed", error);
      return [];
    }),
  ]);

  return applyLeagueFixtureScheduleOverrides(fixture, overrides);
}
