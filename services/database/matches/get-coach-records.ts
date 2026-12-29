import "server-only";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import type { CoachRecordsData } from "@/types/coach-records";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { readCoachRows } from "@/services/database/fee-calculator/read-coach-rows";
import { readPlayerDirectoryRows } from "@/services/database/players/read-directory-rows";
import { logServerError } from "@/lib/log-server-error";
import { mapRowsToPlayers } from "@/services/database/players/parse-player-rows";
import { mapRowsToFeeCalculatorCosts } from "@/services/database/records/fees/cost-rows";
import { mapRowsToFeeCalculatorActuals } from "@/services/database/records/fees/actuals";
import { mapRowsToMatches } from "@/services/database/records/matches/parse-rows";
import { buildCoachRecordsData } from "@/services/database/records/coach/report";
import { DEFAULT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";
import { normalizeDatabaseError } from "@/services/database/records/shared/database-error";

export async function getCoachRecordsData(
  period = getCurrentPeriod(),
): Promise<CoachRecordsData> {
  const cachedAt = new Date().toISOString();

  try {
    assertValidPeriod(period);

    const [{ costsRows, actualsRows, matchRows }, playersRows] = await Promise.all([
      readCoachRows(),
      readPlayerDirectoryRows().catch((error) => {
        logServerError("player.directory_read_failed", error);
        return [];
      }),
    ]);
    const players = mapRowsToPlayers(playersRows);
    const costs = mapRowsToFeeCalculatorCosts(costsRows);
    const actuals = mapRowsToFeeCalculatorActuals(actualsRows);
    const matches = mapRowsToMatches(matchRows, players);

    return buildCoachRecordsData({
      period,
      costs,
      actuals,
      matches,
      status: "ready",
      message: "Registros DT obtenidos desde Supabase.",
      cachedAt,
      revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
    });
  } catch (error) {
    logServerError("coach.records_failed", error);
    const serviceError = normalizeDatabaseError(error);

    return buildCoachRecordsData({
      period,
      costs: [],
      actuals: [],
      matches: [],
      status: "error",
      message: serviceError.message,
      cachedAt,
      revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
    });
  }
}
