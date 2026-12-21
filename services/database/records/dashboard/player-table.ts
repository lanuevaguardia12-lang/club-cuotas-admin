import "server-only";
import type { PlayerRecord } from "@/types/players";
import type { FeeRecord } from "@/services/database/records/fees/types";
import type { FeePlayerCalculation } from "@/types/fee-calculator";
import type { PlayerTableRow, PlayerPaymentStatus } from "@/types/dashboard";
import { summarizePlayerFees } from "@/services/database/records/fees/by-player";
import { playerFromId } from "@/services/database/records/players/from-id";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import { isDroppedPlayer } from "@/services/database/records/dashboard/player-activity";
import { formatCurrency } from "@/lib/fee-calculator/format";
import { formatDate } from "@/services/database/records/shared/format-date";

export function buildPlayerTableRows(
  players: PlayerRecord[],
  fees: FeeRecord[],
  feeCalculations: FeePlayerCalculation[],
  period: string,
): PlayerTableRow[] {
  const feesByPlayer = summarizePlayerFees(fees, period);
  const feeCalculationsByPlayerId = new Map(
    feeCalculations.map((calculation) => [calculation.playerId, calculation]),
  );
  const feeCalculationsByPlayerName = new Map(
    feeCalculations.map((calculation) => [
      normalizeClubPlayerName(calculation.playerName),
      calculation,
    ]),
  );
  const sourcePlayers =
    players.length > 0
      ? players.filter((player) => !isDroppedPlayer(player))
      : Array.from(feesByPlayer.keys(), playerFromId);

  return sourcePlayers.map((player) => {
    const {
      currentFee,
      latestFee,
      latestPaidFee,
      hasOverdue = false,
    } = feesByPlayer.get(player.id) ?? {};
    const calculatedFee =
      feeCalculationsByPlayerId.get(player.id) ??
      feeCalculationsByPlayerName.get(normalizeClubPlayerName(player.name));
    const feeAmount =
      calculatedFee?.finalQuota ?? currentFee?.amount ?? player.monthlyFee ?? 0;
    const feeSource = calculatedFee
      ? "calculator"
      : currentFee
        ? "payments"
        : player.monthlyFee
          ? "player"
          : "none";
    const hasDefinedFee = feeSource !== "none" && feeAmount > 0;
    const status = getPlayerPaymentStatus(
      hasOverdue,
      currentFee,
      latestFee,
      hasDefinedFee,
    );

    return {
      id: player.id,
      name: player.name,
      category: player.category,
      phone: player.phone,
      fee: hasDefinedFee ? formatCurrency(feeAmount) : "-",
      feeAmount,
      feePeriod: period,
      feeSource: hasDefinedFee ? feeSource : "none",
      status,
      lastPayment: latestPaidFee?.paidAt ? formatDate(latestPaidFee.paidAt) : "-",
      lastPaymentDate: latestPaidFee?.paidAt,
      observations: buildPlayerObservation(player, status, hasDefinedFee),
    };
  });
}

function getPlayerPaymentStatus(
  hasOverdue: boolean,
  currentFee?: FeeRecord,
  latestFee?: FeeRecord,
  hasCurrentCharge = false,
): PlayerPaymentStatus {
  if (currentFee?.status === "paid") {
    return "paid";
  }

  if (hasCurrentCharge && !currentFee) {
    return "pending";
  }

  if (hasOverdue) {
    return "debt";
  }

  if (!currentFee && latestFee?.status === "paid") {
    return "paid";
  }

  return "pending";
}

function buildPlayerObservation(
  player: PlayerRecord,
  status: PlayerPaymentStatus,
  hasDefinedFee = true,
) {
  if (player.observations && player.observations !== "-") {
    return player.observations;
  }

  if (!hasDefinedFee) {
    return "Sin cuota definida";
  }

  if (status === "paid") {
    return "Al dia";
  }

  if (status === "debt") {
    return "Requiere seguimiento";
  }

  return "Pendiente de pago";
}
