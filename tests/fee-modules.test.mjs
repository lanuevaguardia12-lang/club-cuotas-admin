import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const runtime = createRuntime();
const { findRefundPercent } = runtime.load("lib/fee-calculator/find-refund-percent.ts");
const { getDefaultRefundPolicy } = runtime.load(
  "lib/fee-calculator/get-default-refund-policy.ts",
);
const { getFeeCalculatorHistoryStartPeriod } = runtime.load(
  "lib/fee-calculator/get-history-start-period.ts",
);
const { buildYearPeriods } = runtime.load("lib/fee-calculator/build-year-periods.ts");

test("la devolución respeta los límites de asistencia y no comparte estado", () => {
  const rules = getDefaultRefundPolicy();
  assert.deepEqual(
    [0, 0.01, 50, 50.01, 100].map((rate) => findRefundPercent(rules, rate)),
    [38, 23, 23, 0, 0],
  );
  rules[0].refundPercent = 99;
  assert.equal(findRefundPercent(getDefaultRefundPolicy(), 0), 38);
});

test("el historial usa el primer costo o ajuste y excluye períodos futuros", () => {
  const costs = [{ startPeriod: "2026-06" }, { startPeriod: "2027-01" }];
  const actuals = [{ period: "2026-04" }];
  assert.equal(getFeeCalculatorHistoryStartPeriod(costs, actuals, "2026-12"), "2026-04");
  assert.equal(getFeeCalculatorHistoryStartPeriod(costs, actuals, "2026-01"), "2026-01");
});

test("el año contiene doce períodos consecutivos con el mes de dos dígitos", () => {
  const periods = buildYearPeriods(2026);
  assert.equal(periods.length, 12);
  assert.equal(periods[0], "2026-01");
  assert.equal(periods[11], "2026-12");
  assert.equal(new Set(periods).size, 12);
});
