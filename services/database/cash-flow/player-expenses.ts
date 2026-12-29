import "server-only";
import { PlayerExpenseStore } from "@/services/database/player-expense-store";
import type {
  CreatePlayerQuotaExpenseInput,
  PlayerQuotaExpense,
} from "@/types/player-expenses";
import { resolveExpenseParties } from "@/services/database/cash-flow/player-expense-parties";
import { invalidateFinanceViews } from "@/services/database/records/shared/cache";

/** Los gastos se guardan junto con su movimiento de caja en PlayerExpenseStore. */
export async function createPlayerQuotaExpense(
  input: CreatePlayerQuotaExpenseInput,
  actor: { id: string; name: string },
): Promise<PlayerQuotaExpense> {
  const { player, rival } = await resolveExpenseParties(input, "create");
  const expense = await new PlayerExpenseStore().create(input, player, rival, actor);
  invalidateFinanceViews();
  return expense;
}

export async function getPlayerQuotaExpenses(): Promise<PlayerQuotaExpense[]> {
  return (await new PlayerExpenseStore().list()).sort((left, right) =>
    right.date.localeCompare(left.date),
  );
}

export async function updatePlayerQuotaExpense(
  id: string,
  input: CreatePlayerQuotaExpenseInput,
  actor: { id: string; name: string },
): Promise<PlayerQuotaExpense> {
  const { player, rival } = await resolveExpenseParties(input, "update");
  const expense = await new PlayerExpenseStore().update(id, input, player, rival, actor);
  invalidateFinanceViews();
  return expense;
}

export async function deletePlayerQuotaExpense(id: string): Promise<void> {
  await new PlayerExpenseStore().delete(id);
  invalidateFinanceViews();
}
