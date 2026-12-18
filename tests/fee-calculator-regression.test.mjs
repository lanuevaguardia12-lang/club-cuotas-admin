import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const { load } = createRuntime();
const {
  buildFeeCalculatorData,
  calculatePlayerCostShare,
  mergeInferredFeeCalculatorActuals,
} = load("services/database/record-codecs.ts");
const { buildBenefitDiscounts } = load(
  "services/database/fee-calculator/benefit-discounts.ts",
);
const { parseLocalizedNumberInput } = load(
  "lib/fee-calculator/parse-localized-number-input.ts",
);
const { costSchema } = load("lib/fee-calculator/action-schemas.ts");
const { getCostTemplate } = load("lib/fee-calculator/cost-templates.ts");

const period = "2027-01";
const previous = "2026-12";
const ana = { id: "ana", name: "Ana Pérez" };
const bea = { id: "bea", name: "Bea Gómez" };
const cost = {
  id: "base",
  name: "Seguro",
  type: "fixed",
  startPeriod: previous,
  active: true,
  amount: 1000,
  forecastUnits: 1,
  splitBetween: 1,
  assignedPlayerIds: [],
};

test("enero usa solo la asistencia y los gastos de diciembre, sin duplicar presencias ni generar saldo a favor", () => {
  const data = buildFeeCalculatorData({
    period,
    players: [ana, bea],
    costs: [cost, { ...cost, id: "new", startPeriod: period }],
    actuals: [],
    playerStatuses: [],
    matches: [
      {
        period: previous,
        players: ["ANA PEREZ", "Ana Pérez"],
        date: "2026-12-01",
        rival: "Sur",
        venue: "Local",
      },
      {
        period: previous,
        players: [],
        date: "2026-12-10",
        rival: "Norte",
        venue: "Visitante",
      },
      { period, players: [ana.name], date: "2027-01-05", rival: "Oeste", venue: "Local" },
    ],
    refundPolicy: [{ fromPercent: 0, toPercent: 50, refundPercent: 25 }],
    expenseCredits: [
      { period: previous, playerName: "ANA PEREZ", amount: 150.25 },
      { period: previous, playerName: ana.name, amount: 50.25 },
      { period, playerName: ana.name, amount: 1000 },
    ],
    benefitDiscounts: { ana: 100.25, bea: 800 },
    status: "ready",
    message: "",
    cachedAt: "",
    revalidateSeconds: 0,
  });
  const [first, second] = data.playerCalculations;
  assert.equal(first.previousPeriod, previous);
  assert.equal(first.attendanceRate, 0.5);
  assert.equal(first.refundAmount, 250);
  assert.equal(first.expenseCredit, 200.5);
  assert.equal(first.finalQuota, 449.25);
  assert.equal(second.finalQuota, 0);
  assert.deepEqual(first.matches, [{ date: "2026-12-01", rival: "Sur" }]);
  assert.deepEqual(data.matchSummaries[0].absentMatches, [
    { date: "2026-12-10", rival: "Norte" },
  ]);
});

test("un monto manual de cero prevalece sobre un real inferido de cancha y se recalculan las horas de DT", () => {
  const court = { ...cost, id: "court", name: "Cancha" };
  const coach = { ...cost, id: "coach", name: "Director técnico" };
  const manual = {
    id: "manual",
    costId: "court",
    period: previous,
    actualUnits: 1,
    actualAmount: 0,
    notes: "Cortesía",
  };
  const costs = [court, coach];
  const actuals = mergeInferredFeeCalculatorActuals(
    costs,
    [manual, { ...manual, id: "auto-coach", costId: "coach" }],
    [
      { period: previous, venue: "Local", coachAttended: true },
      { period: previous, venue: "Visitante", coachAttended: true },
      { period, venue: "Local", coachAttended: true },
    ],
    previous,
  );
  assert.deepEqual(actuals[0], manual);
  assert.equal(actuals[1].actualUnits, 6);
  assert.equal(
    calculatePlayerCostShare(court, costs, actuals, previous, "actual", ana),
    0,
  );
  assert.equal(
    calculatePlayerCostShare(court, costs, actuals, previous, "forecast", ana),
    1000,
  );
});

test("los beneficios se acumulan por jugador y mes y se redondean al final", () => {
  const discounts = buildBenefitDiscounts(
    [
      {
        period,
        allocations: [
          { playerId: "ana", amount: 1.234 },
          { playerId: "ana", amount: 500 },
          { playerId: "bea", amount: 15 },
        ],
      },
      { period, allocations: [{ playerId: "ana", amount: 1.234 }] },
      { period: previous, allocations: [{ playerId: "bea", amount: 350 }] },
    ],
    period,
  );
  assert.deepEqual(discounts, { ana: 2.47, bea: 15 });
});

test("el formulario y el servidor interpretan los mismos importes y rechazan campos vacíos", () => {
  const template = getCostTemplate(
    { period, summary: { players: 3, totalLocalMatchesPreviousPeriod: 0 } },
    "court",
  );
  assert.equal(template.forecastUnits, 1);
  assert.equal(template.splitBetween, 3);
  for (const [raw, expected] of [
    ["$ 368,42", 368.42],
    ["1.234,56", 1234.56],
    ["1,234.56", 1234.56],
    ["76.500", 76500],
    [0, 0],
  ]) {
    assert.equal(parseLocalizedNumberInput(raw), expected);
    assert.equal(costSchema.parse({ ...template, amount: raw }).amount, expected);
  }
  assert.equal(costSchema.safeParse({ ...template, amount: " " }).success, false);
});

test("la vista previa omite paneles cerrados, reutiliza el plan general y respeta una selección parcial", () => {
  const calls = [];
  const { buildBenefitPreview } = createRuntime({
    mocks: {
      "@/lib/fundraising": {
        planFundraisingBenefit: (_, input) => {
          calls.push(input);
          return {
            previews: (input.playerIds ?? ["ana", "bea"]).map((playerId) => ({
              playerId,
              discount: 10,
            })),
          };
        },
        roundMoney: (amount) => amount,
      },
    },
  }).load("lib/fee-calculator/benefit-preview.ts");
  const options = {
    data: { period },
    percent: "12,5",
    sourceId: "evento",
    costId: "costo",
    open: true,
  };
  assert.equal(buildBenefitPreview({ ...options, open: false }).totalDiscount, 0);
  assert.equal(calls.length, 0);
  assert.equal(buildBenefitPreview(options).totalDiscount, 20);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].percent, 12.5);
  const selected = buildBenefitPreview({ ...options, playerIds: ["ana"] });
  assert.equal(selected.eligiblePreviews.length, 2);
  assert.equal(selected.totalDiscount, 10);
  assert.deepEqual(
    selected.previews.map((item) => item.playerId),
    ["ana"],
  );
});

test("si falla la auditoría se registra el evento y se refrescan las vistas sin repetir el guardado del costo", async () => {
  const events = [],
    saved = [],
    paths = [];
  const runtime = createRuntime({
    mocks: {
      "@/lib/log-server-error": { logServerError: (event) => events.push(event) },
      "@/lib/auth/session": {
        getCurrentUser: async () => ({ id: "a", name: "Admin", role: "admin" }),
      },
      "@/services/data-service": {
        getDataService: () => ({
          upsertFeeCalculatorCost: async (input) => saved.push(input),
          recordAuditEvent: async () => {
            throw new Error("audit error");
          },
        }),
      },
      "next/cache": { revalidatePath: (path) => paths.push(path) },
    },
  });
  const { saveFeeCalculatorCost } = runtime.load(
    "app/(dashboard)/fee-calculator/actions.ts",
  );
  await saveFeeCalculatorCost({ ...cost, period, amount: "368,42" });
  assert.equal(saved.length, 1);
  assert.equal(saved[0].amount, 368.42);
  assert.deepEqual(events, ["fee.audit_failed"]);
  assert.deepEqual(paths.sort(), [
    "/",
    "/cash-flow",
    "/fee-calculator",
    "/mi-cuota",
    "/notifications",
    "/players/[playerId]",
  ]);
});
