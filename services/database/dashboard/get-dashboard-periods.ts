import "server-only";
import type { FeeReaders } from "@/services/database/fee-calculator/read-inputs";
import type { DashboardData } from "@/types/dashboard";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { readDashboardPeriods } from "@/services/database/dashboard/read-periods";
import { buildDashboardData } from "@/services/database/records/dashboard/build-dashboard";
import { DEFAULT_PAYMENT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";
import { logServerError } from "@/lib/log-server-error";
import { normalizeDatabaseError } from "@/services/database/records/shared/database-error";
import { buildFallbackDashboardData } from "@/services/database/records/dashboard/fallback";

export async function getDashboardDataForPeriods(
  readers: FeeReaders,
  periods: string[],
): Promise<DashboardData[]> {
  const cachedAt = new Date().toISOString();
  const uniquePeriods = Array.from(new Set(periods));
  if (!uniquePeriods.length) return [];

  try {
    uniquePeriods.forEach(assertValidPeriod);
    const {
      records: { players, fees, message },
      calculatorData,
    } = await readDashboardPeriods(readers, uniquePeriods, cachedAt);
    return calculatorData.map((feeCalculatorData) =>
      buildDashboardData({
        period: feeCalculatorData.period,
        players,
        fees,
        feeCalculations:
          feeCalculatorData.source.status === "error"
            ? []
            : feeCalculatorData.playerCalculations,
        status: players.length === 0 && fees.length === 0 ? "empty" : "ready",
        message:
          players.length === 0 && fees.length === 0
            ? "PostgreSQL conectado, sin jugadores ni cuotas cargadas."
            : message,
        cachedAt,
        revalidateSeconds: DEFAULT_PAYMENT_CACHE_TTL_SECONDS,
      }),
    );
  } catch (error) {
    logServerError("dashboard.read_failed", error);
    const serviceError = normalizeDatabaseError(error);

    return uniquePeriods.map((period) =>
      buildFallbackDashboardData({
        period,
        status: "error",
        message: serviceError.message,
        cachedAt,
        revalidateSeconds: DEFAULT_PAYMENT_CACHE_TTL_SECONDS,
      }),
    );
  }
}
