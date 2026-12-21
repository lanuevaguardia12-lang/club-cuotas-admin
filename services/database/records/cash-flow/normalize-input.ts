import "server-only";
import type {
  UpsertCashFlowTransactionInput,
  CashFlowTransactionRecord,
} from "@/types/dashboard";
import { parseDate } from "@/services/database/record-dates";
import { normalizePeriod } from "@/services/database/records/shared/periods";
import { CashFlowInputError } from "@/lib/cash-flow-errors";
import { normalizeAssignedPlayerIds } from "@/services/database/records/shared/player-list";

export function normalizeCashFlowTransactionInput(
  input: UpsertCashFlowTransactionInput,
): Omit<CashFlowTransactionRecord, "active" | "source" | "createdAt" | "updatedAt"> {
  const date = parseDate(input.date);
  const period = normalizePeriod(input.period);
  const startPeriod = normalizePeriod(input.startPeriod);
  const endPeriod = normalizePeriod(input.endPeriod);

  if (!date) {
    throw new CashFlowInputError("La fecha del movimiento debe ser valida.");
  }

  if (!period || !startPeriod || !endPeriod) {
    throw new CashFlowInputError("El periodo del movimiento debe tener formato AAAA-MM.");
  }

  const repeatsMonthly = Boolean(input.repeatsMonthly);
  const normalizedStartPeriod = repeatsMonthly ? startPeriod : period;
  const normalizedEndPeriod = repeatsMonthly
    ? endPeriod < startPeriod
      ? startPeriod
      : endPeriod
    : period;

  return {
    id: input.id?.trim() ?? "",
    date,
    period,
    type: input.type,
    concept: input.concept.trim(),
    amount: Math.max(Number(input.amount), 0),
    repeatsMonthly,
    startPeriod: normalizedStartPeriod,
    endPeriod: normalizedEndPeriod,
    notes: input.notes?.trim() ?? "",
    scenario: input.scenario ?? "real",
    incomeKind: input.incomeKind ?? "general",
    participantPlayerIds:
      input.incomeKind === "fundraising"
        ? normalizeAssignedPlayerIds(input.participantPlayerIds)
        : [],
    fundraisingAllocations: [],
  };
}
