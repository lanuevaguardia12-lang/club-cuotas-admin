import "server-only";
import type { FeeReaders } from "@/services/database/fee-calculator/read-inputs";
import { calculateFeePeriods } from "@/services/database/fee-calculator/calculate-periods";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import type { FeeCalculatorData } from "@/types/fee-calculator";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { logServerError } from "@/lib/log-server-error";
import { normalizeDatabaseError } from "@/services/database/records/shared/database-error";
import { buildFeeCalculatorData } from "@/services/database/fee-calculator/build-calculator-data";
import { getDefaultRefundPolicy } from "@/lib/fee-calculator/get-default-refund-policy";
import { DEFAULT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";

export async function getFeeCalculatorData(
  readers: FeeReaders,
  period = getCurrentPeriod(),
): Promise<FeeCalculatorData> {
  const cachedAt = new Date().toISOString();

  try {
    assertValidPeriod(period);
    const [data] = await calculateFeePeriods(readers, [period], cachedAt);

    return data;
  } catch (error) {
    logServerError("fee.calculation_failed", error);
    const serviceError = normalizeDatabaseError(error);

    return buildFeeCalculatorData({
      period,
      players: [],
      costs: [],
      actuals: [],
      playerStatuses: [],
      refundPolicy: getDefaultRefundPolicy(),
      matches: [],
      expenseCredits: [],
      status: "error",
      message: serviceError.message,
      cachedAt,
      revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
    });
  }
}
