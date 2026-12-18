import {
  type FeeCalculatorCost,
  type FeeCalculatorCostType,
  type FeeCalculatorData,
} from "@/types/fee-calculator";
import { normalizeText } from "@/lib/normalize-text";
import { getAutoActualCostKind } from "@/lib/fee-calculator/actual-kind";

const typeLabels: Record<FeeCalculatorCostType, string> = {
  coach: "Director técnico",
  court: "Cancha",
  custom: "Adicional variable",
  fixed: "Fijo",
};

export function getUnitLabel(cost: FeeCalculatorCost) {
  const autoActualKind = getAutoActualCostKind(cost);

  if (autoActualKind === "court") {
    return "Canchas";
  }

  if (autoActualKind === "coach") {
    return "Horas";
  }

  return "Cantidad";
}

export function getForecastLabel(cost: FeeCalculatorCost) {
  const autoActualKind = getAutoActualCostKind(cost);

  if (autoActualKind === "court") {
    return "Canchas pronosticadas";
  }

  if (autoActualKind === "coach") {
    return "Horas previstas";
  }

  return "Cantidad estimada";
}

export function getCostTypeLabel(cost: FeeCalculatorCost) {
  const autoActualKind = getAutoActualCostKind(cost);

  if (autoActualKind === "court") {
    return "Cancha";
  }

  if (autoActualKind === "coach") {
    return "Director técnico";
  }

  return typeLabels[cost.type];
}

export function getCostAssignmentLabel(
  cost: FeeCalculatorCost,
  players: FeeCalculatorData["players"],
) {
  if (cost.assignedPlayerIds.length === 0) {
    return "Todos activos";
  }

  const playerNames = cost.assignedPlayerIds.map((playerId) => {
    const normalizedPlayerId = normalizeText(playerId);
    const player = players.find(
      (candidate) =>
        candidate.id === playerId || normalizeText(candidate.name) === normalizedPlayerId,
    );

    return player?.name ?? playerId;
  });

  if (playerNames.length <= 2) {
    return playerNames.join(", ");
  }

  return `${playerNames.slice(0, 2).join(", ")} +${playerNames.length - 2}`;
}
