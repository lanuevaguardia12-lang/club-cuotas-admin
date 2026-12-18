import { type MatchRecord } from "@/types/match-attendance";
import { type PlayerRecord } from "@/types/players";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { getFeeCalculatorHistoryStartPeriod } from "@/lib/fee-calculator/get-history-start-period";
import {
  type FeeCalculatorActual,
  type PlayerExpenseCredit,
  type FeeCalculatorPlayerStatusRecord,
  type FeeCalculatorCost,
  type FeeCalculatorData,
  type FeeRefundPolicyRule,
} from "@/types/fee-calculator";
import { getPreviousPeriod, buildPeriodRange } from "@/lib/fee-calculator/periods";
import {
  mergeInferredFeeCalculatorActuals,
  isLocalMatch,
} from "@/services/database/fee-calculator/infer-actuals";
import {
  calculateCostShare,
  isCostActiveForPeriod,
} from "@/services/database/fee-calculator/cost-share";
import {
  calculateAppBaseQuotaForPeriod,
  calculateBaseQuotaForPeriod,
} from "@/services/database/fee-calculator/base-quota";
import {
  calculatePlayerCostVarianceForPeriod,
  calculatePlayerAdditionalQuotaForPeriod,
} from "@/services/database/fee-calculator/player-adjustments";
import { buildFeeCalculatorAdjustments } from "@/services/database/fee-calculator/adjustments";
import { getFeeCalculatorQuotaDefinition } from "@/services/database/fee-calculator/quota-status";
import {
  mapPlayerToFeeCalculatorPlayer,
  getFeeCalculatorPlayerStatus,
  buildFeeCalculatorPlayerStatusMap,
} from "@/services/database/fee-calculator/player-status";
import { prepareAttendance } from "@/services/database/fee-calculator/attendance";
import { sumExpenseCredits } from "@/services/database/fee-calculator/expense-credits";
import {
  buildQuotaWithAdjustmentsAndRefundsByPlayerForPeriod,
  getPlayerQuotaValue,
} from "@/services/database/fee-calculator/previous-quota";
import { buildPlayerFeeCalculation } from "@/services/database/fee-calculator/player-calculation";

/** Calcula un período completo sin consultar ni modificar la base de datos. */
export function buildFeeCalculatorData({
  period,
  players,
  costs,
  actuals,
  playerStatuses,
  refundPolicy,
  matches,
  expenseCredits,
  benefitDiscounts = {},
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  players: PlayerRecord[];
  costs: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  playerStatuses: FeeCalculatorPlayerStatusRecord[];
  refundPolicy: FeeRefundPolicyRule[];
  matches: MatchRecord[];
  expenseCredits: PlayerExpenseCredit[];
  benefitDiscounts?: Record<string, number>;
  status: FeeCalculatorData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): FeeCalculatorData {
  const previousPeriod = getPreviousPeriod(period);
  const playerStatusMap = buildFeeCalculatorPlayerStatusMap(playerStatuses, period);
  const calculatorPlayers = players.map((player) =>
    mapPlayerToFeeCalculatorPlayer(player, playerStatusMap),
  );
  const activePlayerIds = new Set(
    calculatorPlayers
      .filter((player) => player.status === "active")
      .map((player) => player.id),
  );
  const activePlayers = players.filter((player) => activePlayerIds.has(player.id));
  const activeCosts = costs.filter((cost) => cost.active);
  const currentPeriodCosts = activeCosts.filter((cost) =>
    isCostActiveForPeriod(cost, period),
  );
  const historyStartPeriod = getFeeCalculatorHistoryStartPeriod(
    activeCosts,
    actuals,
    previousPeriod,
  );
  const actualPeriods = buildPeriodRange(
    getPreviousPeriod(historyStartPeriod),
    previousPeriod,
  );
  const effectiveActuals = actualPeriods.reduce(
    (mergedActuals, actualPeriod) =>
      mergeInferredFeeCalculatorActuals(
        activeCosts,
        mergedActuals,
        matches,
        actualPeriod,
      ),
    actuals,
  );
  const adjustments = buildFeeCalculatorAdjustments(
    activeCosts,
    effectiveActuals,
    previousPeriod,
  );

  const previousStatuses = buildFeeCalculatorPlayerStatusMap(
    playerStatuses,
    previousPeriod,
  );
  const previousQuotaWithAdjustmentsAndRefundsByPlayer =
    buildQuotaWithAdjustmentsAndRefundsByPlayerForPeriod({
      period: previousPeriod,
      players,
      costs: activeCosts,
      actuals: effectiveActuals,
      playerStatuses,
      statusMap: previousStatuses,
      refundPolicy,
      matches,
    });
  const previousPeriodMatches = matches.filter(
    (match) => match.period === previousPeriod,
  );
  const quotaDefinition = getFeeCalculatorQuotaDefinition({
    activeCosts,
    actuals,
    currentPeriod: period,
    effectiveActuals,
    previousPeriod,
    previousPeriodMatches,
  });
  const totalMatchesPreviousPeriod = previousPeriodMatches.length;
  const totalLocalMatchesPreviousPeriod =
    previousPeriodMatches.filter(isLocalMatch).length;
  const coachHoursPreviousPeriod =
    previousPeriodMatches.filter((match) => match.coachAttended).length * 3;
  const plannedCurrentQuota = calculateBaseQuotaForPeriod(
    activeCosts,
    effectiveActuals,
    period,
    "forecast",
  );
  const previousPeriodBaseQuota = calculateAppBaseQuotaForPeriod(
    activeCosts,
    effectiveActuals,
    previousPeriod,
  );
  const previousCostVariance = adjustments
    .filter((adjustment) => adjustment.type !== "custom")
    .reduce((total, adjustment) => total + adjustment.variance, 0);
  const baseQuota = Math.max(plannedCurrentQuota + previousCostVariance, 0);
  const additionalQuota =
    currentPeriodCosts
      .filter((cost) => cost.type === "custom")
      .reduce(
        (total, cost) =>
          total +
          calculateCostShare(cost, activeCosts, effectiveActuals, period, "forecast"),
        0,
      ) +
    adjustments
      .filter((adjustment) => adjustment.type === "custom")
      .reduce((total, adjustment) => total + adjustment.variance, 0);

  const attendance = prepareAttendance(previousPeriodMatches, previousPeriod);
  const matchSummaries = activePlayers.map(attendance);
  const credits = sumExpenseCredits(expenseCredits, previousPeriod);
  const calculations = activePlayers.map((player, index) => {
    const wasInactivePreviousPeriod =
      getFeeCalculatorPlayerStatus(player, previousStatuses) === "inactive";
    const plannedCurrentQuota = calculateBaseQuotaForPeriod(
      activeCosts,
      effectiveActuals,
      period,
      "forecast",
      player,
    );
    const previousCostVariance = wasInactivePreviousPeriod
      ? 0
      : calculatePlayerCostVarianceForPeriod(
          activeCosts,
          effectiveActuals,
          previousPeriod,
          player,
        );
    const baseQuota = Math.max(plannedCurrentQuota + previousCostVariance, 0);
    const previousBaseQuota = calculateAppBaseQuotaForPeriod(
      activeCosts,
      effectiveActuals,
      previousPeriod,
      player,
    );

    return buildPlayerFeeCalculation({
      player,
      period,
      previousPeriod,
      baseQuota,
      additionalQuota: calculatePlayerAdditionalQuotaForPeriod(
        activeCosts,
        effectiveActuals,
        period,
        player,
        wasInactivePreviousPeriod,
      ),
      benefitDiscount: benefitDiscounts[player.id] ?? 0,
      plannedCurrentQuota,
      previousBaseQuota,
      previousQuotaWithAdjustmentsAndRefunds:
        getPlayerQuotaValue(previousQuotaWithAdjustmentsAndRefundsByPlayer, player) ??
        previousBaseQuota,
      previousCostVariance,

      attendance: matchSummaries[index],
      refundPolicy,
      creditedExpenses: credits.get(normalizeClubPlayerName(player.name)) ?? 0,
      skipPreviousPeriodEffects: wasInactivePreviousPeriod,
    });
  });

  return {
    period,
    previousPeriod,
    costs,
    actuals: effectiveActuals,
    adjustments,
    players: calculatorPlayers,
    refundPolicy,
    playerCalculations: calculations,
    matchSummaries,
    summary: {
      period,
      previousPeriod,
      quotaStatus: quotaDefinition.status,
      quotaStatusReasons: quotaDefinition.reasons,
      plannedCurrentQuota,
      previousBaseQuota: previousPeriodBaseQuota,
      previousCostVariance,
      baseQuota,
      additionalQuota,
      activeCosts: currentPeriodCosts.length,
      players: activePlayers.length,
      totalMatchesPreviousPeriod,
      totalLocalMatchesPreviousPeriod,
      coachHoursPreviousPeriod,
    },
    emptyState: {
      title: status === "ready" ? "Calculador de cuota" : "Calculador sin costos",
      description:
        status === "ready"
          ? "Cuotas calculadas con costos, asistencia, devoluciones y gastos."
          : "Cargá los costos mensuales para calcular la cuota base y la cuota por jugador.",
    },
    source: {
      provider: "postgresql",
      status,
      message,
      cachedAt,
      revalidateSeconds,
    },
  };
}
