import type { FinanceCalculationInputs } from "@/services/database/records/fees/types";
import { DEFAULT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";
import { mapRowsToPlayers } from "@/services/database/players/parse-player-rows";
import {
  mapRowsToFeeCalculatorCostRecords,
  activeCalculatorCosts,
} from "@/services/database/records/fees/cost-rows";
import { mapRowsToFeeCalculatorActuals } from "@/services/database/records/fees/actuals";
import { mapRowsToFeeCalculatorPlayerStatuses } from "@/services/database/records/fees/player-status";
import { mapRowsToRefundPolicy } from "@/services/database/records/fees/refund-policy";
import { mapRowsToMatches } from "@/services/database/records/matches/parse-rows";
import { mapClubExpenseRowsToPlayerCredits } from "@/services/database/records/fees/expense-credits";
import { buildFeeCalculatorData } from "@/services/database/fee-calculator/build-calculator-data";
import {
  calculatePlayerCostShare,
  isCostActiveForPeriod,
} from "@/services/database/fee-calculator/cost-share";
import { buildBenefitDiscounts } from "@/services/database/fee-calculator/benefit-discounts";

type FeeInputs = Pick<
  FinanceCalculationInputs,
  "financialRows" | "playersRows" | "ledger"
>;

/** Caja y cuotas pueden calcular varios meses a partir de una misma lectura. */
export function prepareFeePeriods(
  { financialRows, playersRows, ledger }: FeeInputs,
  cachedAt: string,
) {
  const {
    costsRows,
    actualsRows,
    playerStatusRows,
    refundPolicyRows,
    matchRows,
    expenseRows,
  } = financialRows;
  const players = mapRowsToPlayers(playersRows);
  const costRecords = mapRowsToFeeCalculatorCostRecords(costsRows);
  const costs = activeCalculatorCosts(costRecords);
  const actuals = mapRowsToFeeCalculatorActuals(actualsRows);
  const playerStatuses = mapRowsToFeeCalculatorPlayerStatuses(playerStatusRows);
  const refundPolicy = mapRowsToRefundPolicy(refundPolicyRows);
  const matches = mapRowsToMatches(matchRows, players);
  const expenseCredits = mapClubExpenseRowsToPlayerCredits(expenseRows);
  const status = players.length === 0 && costs.length === 0 ? "empty" : "ready";
  const message =
    players.length === 0 && costs.length === 0
      ? "PostgreSQL conectado, sin costos del calculador cargados."
      : "Calculador de cuota obtenido desde Supabase.";

  function calculate(period: string) {
    return buildFeeCalculatorData({
      benefitDiscounts: buildBenefitDiscounts(ledger.applications, period),
      period,
      players,
      costs,
      actuals,
      playerStatuses,
      refundPolicy,
      matches,
      expenseCredits,
      status,
      message,
      cachedAt,
      revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
    });
  }
  return { calculate, players, costs, costRecords, actuals, matches };
}

export function buildFeePeriods(periods: string[], cachedAt: string, inputs: FeeInputs) {
  const { ledger } = inputs;
  const { calculate, players, costs, actuals } = prepareFeePeriods(inputs, cachedAt);
  return periods.map((period) => ({
    ...calculate(period),
    benefitCostShares: Object.fromEntries(
      costs
        .filter((cost) => cost.type === "custom" && isCostActiveForPeriod(cost, period))
        .map((cost) => [
          cost.id,
          Object.fromEntries(
            players.map((player) => [
              player.id,
              calculatePlayerCostShare(cost, costs, actuals, period, "forecast", player),
            ]),
          ),
        ]),
    ),
    fundraisingSources: ledger.sources,
    benefitApplications: ledger.applications,
    benefitEvents: ledger.events,
  }));
}
