import "server-only";

import { randomUUID } from "node:crypto";

import type { CashFlowTransaction } from "@/types/dashboard";
import type {
  CreatePlayerQuotaExpenseInput,
  PlayerQuotaExpense,
} from "@/types/player-expenses";
import {
  financeDatabaseEnabled,
  FinanceStore,
  financeTransaction,
} from "@/services/database/finance-store";

export class PlayerExpenseStore {
  async list(): Promise<PlayerQuotaExpense[]> {
    if (!financeDatabaseEnabled()) return [];
    return new FinanceStore().list<PlayerQuotaExpense>("player_expenses");
  }

  async create(
    input: CreatePlayerQuotaExpenseInput,
    player: { id: string; name: string },
    rival?: { id: string; name: string },
    actor?: { id: string; name: string },
  ): Promise<PlayerQuotaExpense> {
    if (!financeDatabaseEnabled()) {
      throw new Error(
        "Los gastos de jugadores requieren FINANCE_DATA_SOURCE=postgresql.",
      );
    }

    return financeTransaction(async () => {
      const store = new FinanceStore();
      const id = `player-expense-${randomUUID()}`;
      const createdAt = new Date().toISOString();
      const period = input.date.slice(0, 7);
      const amount = Math.round(input.amount * 100) / 100;
      const expense: PlayerQuotaExpense = {
        id,
        date: input.date,
        period,
        playerId: player.id,
        playerName: player.name,
        rivalId: rival?.id,
        rivalName: rival?.name,
        concept: input.concept,
        amount,
        createdBy: actor?.id ?? "admin",
        createdAt,
      };
      const transaction: CashFlowTransaction = {
        id,
        date: input.date,
        period,
        type: "expense",
        concept: input.concept,
        amount,
        repeatsMonthly: false,
        startPeriod: period,
        endPeriod: period,
        notes: [
          `Pagó ${player.name}; se descuenta de su próxima cuota.`,
          rival ? `Rival: ${rival.name}.` : "",
        ]
          .filter(Boolean)
          .join(" "),
        active: true,
        source: "manual",
        scenario: "real",
      };

      await store.save("cash_flow", {
        ...transaction,
        createdAt,
        updatedAt: createdAt,
      });
      await store.save("player_expenses", expense);
      return expense;
    });
  }

  async update(
    id: string,
    input: CreatePlayerQuotaExpenseInput,
    player: { id: string; name: string },
    rival?: { id: string; name: string },
    actor?: { id: string; name: string },
  ): Promise<PlayerQuotaExpense> {
    return financeTransaction(async () => {
      const store = new FinanceStore();
      const expenses = await store.list<PlayerQuotaExpense>("player_expenses");
      const existing = expenses.find((expense) => expense.id === id);
      if (!existing) throw new Error("No se encontró el gasto.");
      const transactions = await store.list<CashFlowTransaction>("cash_flow");
      const transaction = transactions.find((item) => item.id === id);
      if (!transaction)
        throw new Error("No se encontró el movimiento asociado al gasto.");

      const period = input.date.slice(0, 7);
      const amount = Math.round(input.amount * 100) / 100;
      const updated: PlayerQuotaExpense = {
        ...existing,
        date: input.date,
        period,
        playerId: player.id,
        playerName: player.name,
        rivalId: rival?.id,
        rivalName: rival?.name,
        concept: input.concept,
        amount,
        updatedBy: actor?.id,
        updatedAt: new Date().toISOString(),
      };
      await store.save("cash_flow", {
        ...transaction,
        date: input.date,
        period,
        startPeriod: period,
        endPeriod: period,
        concept: input.concept,
        amount,
        notes: [
          `Pagó ${player.name}; se descuenta de su próxima cuota.`,
          rival ? `Rival: ${rival.name}.` : "",
        ]
          .filter(Boolean)
          .join(" "),
        updatedAt: updated.updatedAt,
      });
      await store.save("player_expenses", updated);
      return updated;
    });
  }

  async delete(id: string): Promise<void> {
    await financeTransaction(async () => {
      const store = new FinanceStore();
      const expenses = await store.list<PlayerQuotaExpense>("player_expenses");
      if (!expenses.some((expense) => expense.id === id))
        throw new Error("No se encontró el gasto.");
      await store.delete("player_expenses", id);
      await store.delete("cash_flow", id);
    });
  }
}
