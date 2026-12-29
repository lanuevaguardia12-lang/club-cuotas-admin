import "server-only";
import type {
  UpdateFeeCalculatorPlayerStatusInput,
  FeeCalculatorPlayerStatusRecord,
} from "@/types/fee-calculator";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { normalizeFeeCalculatorPlayerStatusInput } from "@/services/database/records/fees/player-status";
import { FinanceStore } from "@/services/database/finance-store";
import { createId } from "@/services/database/records/shared/id";

export async function updateFeeCalculatorPlayerStatus(
  input: UpdateFeeCalculatorPlayerStatusInput,
): Promise<void> {
  assertValidPeriod(input.period);

  const playerStatus = normalizeFeeCalculatorPlayerStatusInput(input);

  const now = new Date().toISOString();

  const existing = (
    await new FinanceStore().list<FeeCalculatorPlayerStatusRecord>("player_statuses")
  ).find(
    (item) =>
      item.playerId === playerStatus.playerId && item.period === playerStatus.period,
  );
  await new FinanceStore().save("player_statuses", {
    ...playerStatus,
    id: existing?.id || createId("player-status"),
    updatedAt: now,
  });
}
