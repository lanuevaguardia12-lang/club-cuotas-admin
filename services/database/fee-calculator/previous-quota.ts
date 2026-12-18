import { type MatchRecord } from "@/types/match-attendance";
import { type PlayerRecord, type PlayerDirectoryStatus } from "@/types/players";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { findRefundPercent } from "@/lib/fee-calculator/find-refund-percent";
import {
  type FeeCalculatorActual,
  type FeeCalculatorPlayerStatusRecord,
  type FeeCalculatorCost,
  type FeeRefundPolicyRule,
} from "@/types/fee-calculator";
import { getPreviousPeriod } from "@/lib/fee-calculator/periods";
import {
  calculateAppBaseQuotaForPeriod,
  calculateBaseQuotaForPeriod,
} from "@/services/database/fee-calculator/base-quota";
import { calculatePlayerAdditionalQuotaForPeriod } from "@/services/database/fee-calculator/player-adjustments";
import {
  getFeeCalculatorPlayerStatus,
  buildFeeCalculatorPlayerStatusMap,
} from "@/services/database/fee-calculator/player-status";
import { prepareAttendance } from "@/services/database/fee-calculator/attendance";

/** Reconstruye la cuota anterior antes de descontar beneficios y gastos personales. */
export function buildQuotaWithAdjustmentsAndRefundsByPlayerForPeriod({
  period,
  players,
  costs,
  actuals,
  playerStatuses,
  statusMap,
  refundPolicy,
  matches,
}: {
  period: string;
  players: PlayerRecord[];
  costs: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  playerStatuses: FeeCalculatorPlayerStatusRecord[];
  statusMap: Map<string, PlayerDirectoryStatus>;
  refundPolicy: FeeRefundPolicyRule[];
  matches: MatchRecord[];
}) {
  const previousPeriod = getPreviousPeriod(period);

  const activePlayers = players.filter(
    (player) => getFeeCalculatorPlayerStatus(player, statusMap) === "active",
  );
  const previousStatuses = buildFeeCalculatorPlayerStatusMap(
    playerStatuses,
    previousPeriod,
  );
  const attendance = prepareAttendance(
    matches.filter((match) => match.period === previousPeriod),
    previousPeriod,
  );
  const quotasByPlayer = new Map<string, number>();

  for (const player of activePlayers) {
    const wasInactivePreviousPeriod =
      getFeeCalculatorPlayerStatus(player, previousStatuses) === "inactive";
    const baseQuota = wasInactivePreviousPeriod
      ? calculateBaseQuotaForPeriod(costs, actuals, period, "forecast", player)
      : calculateAppBaseQuotaForPeriod(costs, actuals, period, player);
    const refundBase = wasInactivePreviousPeriod
      ? 0
      : calculateAppBaseQuotaForPeriod(costs, actuals, previousPeriod, player);
    const { attendanceRate } = attendance(player);
    const refundPercent =
      refundBase > 0 ? findRefundPercent(refundPolicy, attendanceRate * 100) : 0;
    const additionalQuota = calculatePlayerAdditionalQuotaForPeriod(
      costs,
      actuals,
      period,
      player,
      wasInactivePreviousPeriod,
    );
    setPlayerQuotaValue(
      quotasByPlayer,
      player,
      Math.max(baseQuota - refundBase * (refundPercent / 100) + additionalQuota, 0),
    );
  }

  return quotasByPlayer;
}

export function getPlayerQuotaValue(
  quotasByPlayer: Map<string, number> | undefined,
  player: PlayerRecord,
) {
  if (!quotasByPlayer) {
    return undefined;
  }

  return (
    quotasByPlayer.get(player.id) ??
    quotasByPlayer.get(normalizeClubPlayerName(player.name))
  );
}

function setPlayerQuotaValue(
  quotasByPlayer: Map<string, number>,
  player: PlayerRecord,
  value: number,
) {
  quotasByPlayer.set(player.id, value);

  const normalizedPlayerName = normalizeClubPlayerName(player.name);

  if (normalizedPlayerName) {
    quotasByPlayer.set(normalizedPlayerName, value);
  }
}
