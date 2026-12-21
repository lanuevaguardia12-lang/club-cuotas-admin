import "server-only";
import type {
  UpsertFeeCalculatorCostInput,
  FeeCalculatorCost,
} from "@/types/fee-calculator";
import { normalizePeriod } from "@/services/database/records/shared/periods";
import { DataServiceError } from "@/services/data-service-error";
import { normalizeAssignedPlayerIds } from "@/services/database/records/shared/player-list";

export function normalizeFeeCalculatorCostInput(
  input: UpsertFeeCalculatorCostInput,
): Omit<FeeCalculatorCost, "active" | "createdAt" | "updatedAt"> {
  const startPeriod = normalizePeriod(input.startPeriod);
  const endPeriod = normalizePeriod(input.endPeriod);
  const period = startPeriod ?? endPeriod;

  if (!period) {
    throw new DataServiceError(
      "El mes del costo debe tener formato AAAA-MM.",
      "CONFIGURATION_ERROR",
    );
  }

  return {
    id: input.id?.trim() ?? "",
    name: input.name.trim(),
    type: input.type,
    startPeriod: period,
    endPeriod: period,
    amount: Math.max(Number(input.amount), 0),
    repeatsMonthly: false,
    splitBetween: Math.max(Math.round(Number(input.splitBetween)), 1),
    assignedPlayerIds: normalizeAssignedPlayerIds(input.assignedPlayerIds),
    forecastUnits: Math.max(Number(input.forecastUnits), 0),
    notes: input.notes?.trim() ?? "",
  };
}
