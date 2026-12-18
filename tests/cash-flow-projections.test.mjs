import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const { load } = createRuntime({ now: "2026-03-12T12:00:00Z" });
const { buildCashFlowData, buildFeeCalculatorOperatingCostCashFlowTransactions } = load(
  "services/database/record-codecs.ts",
);
const { expandCashFlowTransactions } = load(
  "services/database/cash-flow/recurring-transactions.ts",
);
const period = "2026-02";
function movement(id, amount, patch = {}) {
  return {
    id,
    amount,
    date: period + "-05",
    period,
    startPeriod: period,
    endPeriod: period,
    concept: id,
    type: "expense",
    repeatsMonthly: false,
    active: true,
    source: "manual",
    scenario: "real",
    notes: "",
    ...patch,
  };
}
function project(transactions, draftTransactions = []) {
  return buildCashFlowData({
    period,
    transactions,
    draftTransactions,
    feeIncomeByPeriod: new Map([[period, 368.42]]),
    status: "ready",
    message: "",
    cachedAt: "",
    revalidateSeconds: 0,
  });
}
test("caja separa los borradores, conserva el saldo inicial y no duplica adelantos de jugadores", () => {
  const data = project(
    [
      movement("anterior", 200, { period: "2025-12", type: "income" }),
      movement("alquiler", 100),
      movement("player-expense-1", 75),
      movement("venta", 10, { type: "income" }),
    ],
    [movement("prueba", 500, { scenario: "draft" })],
  );
  const point = data.charts.annual[1];
  assert.equal(point.openingCashBalance, 200);
  assert.equal(point.feeIncome, 368.42);
  assert.equal(point.additionalIncome, 10);
  assert.equal(point.gastos, 100);
  assert.equal(Math.round(point.cashBalance * 100), 47842);
  assert.equal(data.transactions.length, 4);
  assert.equal(data.draft.charts.annual[1].gastos, 500);
  assert.equal(data.draft.charts.annual[1].openingCashBalance, 0);
  assert.equal(
    data.draft.charts.annual[1].negativeCashBalance,
    data.draft.charts.annual[1].cashBalance,
  );
  assert.deepEqual(
    data.charts.monthly.find((item) => item.period === period),
    point,
  );
});
test("la recurrencia respeta fin de mes, año bisiesto y períodos incluidos", () => {
  const expense = movement("abono", 100, {
    date: "2024-01-31",
    period: "2024-01",
    startPeriod: "2024-01",
    endPeriod: "2024-03",
    repeatsMonthly: true,
  });
  assert.deepEqual(
    expandCashFlowTransactions([expense], ["2024-02", "2024-03", "2024-04"]).map(
      (t) => t.date,
    ),
    ["2024-02-29", "2024-03-31"],
  );
  assert.equal(expense.date, "2024-01-31");
});
test("cancha y DT se imputan al mes correspondiente incluso al cruzar diciembre", () => {
  const costs = ["court", "coach"].map((type) => ({
    id: type,
    type,
    name: type,
    active: true,
    startPeriod: "2025-12",
    amount: 100,
  }));
  const actuals = costs.map((c) => ({
    costId: c.id,
    period: "2025-12",
    actualUnits: 3,
    actualAmount: 175.12,
  }));
  const rows = buildFeeCalculatorOperatingCostCashFlowTransactions({
    costs,
    actuals,
    sourcePeriods: ["2025-12"],
    targetPeriods: new Set(["2025-12", "2026-01"]),
  });
  assert.deepEqual(
    rows.map((row) => [row.period, row.concept, row.amount]),
    [
      ["2025-12", "Cancha real", 175.12],
      ["2026-01", "Horas DT reales", 175.12],
    ],
  );
});
test("los conceptos menores se agrupan sin perder gastos en la matriz anual", () => {
  const data = project(Array.from({ length: 8 }, (_, i) => movement("gasto" + i, i + 1)));
  assert.equal(data.charts.annual[1].expense_otros_gastos, 3);
  assert.equal(data.charts.annual[1].gastos, 36);
  assert.equal(data.charts.matrixRows.filter((row) => row.type === "expense").length, 8);
});
test("un gasto confirmado sigue guardado aunque falle el refresco de vistas", async () => {
  const saved = [],
    logs = [];
  const { createPlayerQuotaExpenseAction } = createRuntime({
    mocks: {
      "@/lib/auth/session": {
        getCurrentUser: async () => ({ id: "a", name: "Admin", role: "admin" }),
      },
      "@/lib/log-server-error": { logServerError: (event) => logs.push(event) },
      "@/services/data-service": {
        getDataService: () => ({
          createPlayerQuotaExpense: async (input) => {
            saved.push(input);
            return { ...input, playerName: "Ana" };
          },
        }),
      },
      "next/cache": {
        revalidatePath: () => {
          throw Error("refresh");
        },
      },
    },
  }).load("app/(dashboard)/cash-flow/player-expenses-actions.ts");
  const result = await createPlayerQuotaExpenseAction({
    amount: "1.234,56",
    playerId: "p",
    date: "2026-02-05",
    concept: "Agua",
  });
  assert.equal(result.ok, true);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].amount, 1234.56);
  assert.deepEqual(logs, ["cash-flow.refresh_failed"]);
});
