import "server-only";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import type { CashFlowData } from "@/types/dashboard";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { buildCashFlowFromSnapshot } from "@/services/database/cash-flow/from-snapshot";
import { readFinanceCalculationInputs } from "@/services/database/player-payment/read-finance-inputs";
import { logServerError } from "@/lib/log-server-error";
import { buildFallbackCashFlowData } from "@/services/database/cash-flow/fallback";
import { DEFAULT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";

export async function getCashFlowData(
  period = getCurrentPeriod(),
): Promise<CashFlowData> {
  const cachedAt = new Date().toISOString();

  try {
    assertValidPeriod(period);
    return buildCashFlowFromSnapshot(
      period,
      await readFinanceCalculationInputs(),
      cachedAt,
    );
  } catch (error) {
    logServerError("cash-flow.read_failed", error);
    return buildFallbackCashFlowData({
      period,
      status: "error",
      message:
        "No pudimos calcular el Cashflow con los datos actuales. Actualizá la página para volver a intentarlo.",
      cachedAt,
      revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
    });
  }
}
