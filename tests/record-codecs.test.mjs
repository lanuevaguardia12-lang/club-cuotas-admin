import assert from "node:assert/strict";
import test from "node:test";
import { createRuntime } from "./runtime.mjs";
import { decodeArchive } from "../scripts/db/decode-archive.mjs";

const { load } = createRuntime();
const codecs = load("services/database/record-codecs.ts");

test("El importador conserva importes en centavos y vincula pagos históricos por jugador y mes", () => {
  const data = decodeArchive(
    {
      Jugadores: [
        ["id", "nombre"],
        ["p1", "Ana Pérez"],
      ],
      Cuotas: [
        ["jugador_id", "periodo", "monto", "estado"],
        ["p1", "octubre de 2026", "$ 1.368,42", "pendiente"],
      ],
      "Respuestas de formulario": [
        ["jugador", "año", "mes", "fecha"],
        ["Ana Perez", "2026", "octubre", "17/10/26 9:05"],
        ["Otra", "2026", "octubre", "17/10/26 9:05"],
      ],
    },
    codecs,
  );
  assert.equal(data.fees.length, 1);
  const [fee] = data.fees;
  assert.equal(fee.status, "paid");
  assert.equal(fee.period, "2026-10");
  assert.equal(fee.paidAt, "2026-10-17T09:05");
  assert.equal(fee.amount, 1368.42);
  const { headers, row, parse } = codecs.financeCodec.fees;
  assert.equal(parse([headers, row(headers, fee)])[0].amount, 1368.42);
});

test("Directorio mantiene rol, número de socio y vínculo al jugador sin aceptar filas sin usuario", () => {
  const { headers, parse, row } = codecs.directoryCodec.accounts;
  const accounts = parse([
    ["user_id", "usuario", "rol", "member_number", "jugador_id"],
    ["u1", "ana", "coach", "42", "p1"],
    ["u2", "", "admin", "3", ""],
  ]);
  assert.equal(accounts.length, 1);
  const [account] = accounts;
  assert.equal(account.role, "coach");
  assert.equal(account.memberNumber, 42);
  assert.equal(account.playerId, "p1");
  assert.deepEqual(parse([headers, row(headers, account)]), accounts);
});

test("Pagos de proveedor conservan fechas de creación y actualización distintas al serializarse", () => {
  const { headers, parse, row } = codecs.financeCodec.payments;
  const [payment] = parse([
    [
      "external_id",
      "jugador_id",
      "proveedor",
      "importe",
      "estado",
      "created_at",
      "updated_at",
      "periodo",
    ],
    [
      "ext1",
      "p1",
      "stripe",
      "368,42",
      "aprobado",
      "2026-10-10T10:00:00Z",
      "2026-10-12T10:00:00Z",
      "10/2026",
    ],
  ]);
  const [saved] = parse([headers, row(headers, payment)]);
  assert.equal(saved.amount, 368.42);
  assert.equal(saved.period, "2026-10");
  assert.equal(saved.status, "approved");
  assert.equal(saved.createdAt, "2026-10-10T10:00:00.000Z");
  assert.equal(saved.updatedAt, "2026-10-12T10:00:00.000Z");
});

test("La importación incluye inactivos y la vista de caja y costos filtra sin alterar el archivo", () => {
  const rows = [
    ["id", "nombre", "monto", "activo", "jugadores_asignados"],
    ["a", "Seguro", "1.234,56", "Sí", "p1,p1; p2"],
    ["b", "Baja", "2.000", "No", "Todos activos"],
  ];
  const raw = codecs.financeCodec.costs.parse(rows);
  assert.deepEqual(
    raw.map((r) => r.assignedPlayerIds),
    [["p1", "p2"], []],
  );
  assert.deepEqual(
    codecs.mapRowsToFeeCalculatorCosts(rows).map((r) => r.id),
    ["a"],
  );
  assert.equal(codecs.financeCodec.cash_flow.parse(rows).length, 2);
  assert.deepEqual(
    codecs.mapRowsToCashFlowTransactions(rows).map((r) => r.id),
    ["a"],
  );
  assert.equal(raw.length, 2);
});

test("El resumen respeta el primer registro del mes, la deuda histórica y el pago más reciente", () => {
  const { buildPlayerTableRows } = load(
    "services/database/records/dashboard/player-table.ts",
  );
  const fees = [
    { playerId: "p1", period: "2026-10", amount: 520, status: "pending" },
    {
      playerId: "p1",
      period: "2026-10",
      amount: 999,
      status: "paid",
      paidAt: "2026-10-01",
    },
    { playerId: "p1", period: "2026-08", amount: 25, status: "overdue" },
    {
      playerId: "p1",
      period: "2026-09",
      amount: 42,
      status: "paid",
      paidAt: "2026-10-08",
    },
    { playerId: "p2", period: "2026-09", amount: 60, status: "overdue" },
    { playerId: "p2", period: "2026-10", amount: 70, status: "paid" },
  ];
  const before = structuredClone(fees);
  const [a, b] = buildPlayerTableRows([], fees, [], "2026-10");
  assert.equal(a.feeAmount, 520);
  assert.equal(a.lastPaymentDate, "2026-10-08");
  assert.equal(a.status, "debt");
  assert.equal(b.status, "paid");
  assert.deepEqual(fees, before);
});

test("Asistencias combinan duplicados sin mezclar copa y liga y mantienen la primera carga", () => {
  const matches = codecs.matchesCodec.parse([
    ["fecha", "rival", "jugadores", "competencia", "marca_temporal", "dt"],
    ["17/10/26", "Norte", "Ana, Bea", "liga", "18/10/26 20:00", "No"],
    ["17/10/26", "Norte", "Ana; Carla", "liga", "18/10/26 10:00", "Sí"],
    ["17/10/26", "Norte", "Bea", "copa", "18/10/26 15:00", "Sí"],
  ]);
  assert.equal(matches.length, 2);
  const league = matches.find((m) => m.sourceType === "league");
  assert.deepEqual(league.players, ["Ana", "Bea", "Carla"]);
  assert.equal(league.loadedAt, "2026-10-18T10:00");
  assert.equal(league.coachAttended, true);
});

test("Fixture y MVP aplican los mismos ajustes sin reemplazar el marcador oficial", () => {
  const { createMatchOverrideMapper } = load("lib/league/apply-match-override.ts");
  const match = {
    id: "1",
    status: "played",
    localScore: 3,
    visitorScore: 2,
    goals: [],
    goalEvents: [],
  };
  const override = {
    matchId: "1",
    dateTime: "2026-10-16T09:05",
    goalScorers: ["Ana x2"],
    localScore: 4,
    visitorScore: 0,
    updatedAt: "2026-10-17",
  };
  const current = createMatchOverrideMapper([override])(match);
  const [legacy] = codecs.applyFixtureMatchScheduleOverrides(
    [match],
    [{ ...override, dateTime: "16/10/26 9:05" }],
  );
  assert.deepEqual(legacy, current);
  assert.equal(current.localScore, 3);
  assert.equal(current.visitorScore, 2);
  assert.equal(current.time, "09:05");
  assert.equal(current.goalEvents.length, 2);
  assert.deepEqual(match.goalEvents, []);
});

test("La invalidación de caché espera la transacción y registra el fallo sin repetir la escritura", () => {
  const events = [];
  let active = true;
  const cache = createRuntime({
    mocks: {
      "@/services/database/finance-store": { inFinanceTransaction: () => active },
      "next/cache": {
        unstable_expireTag: () => {
          throw new Error("cache");
        },
      },
      "@/lib/log-server-error": { logServerError: (event) => events.push(event) },
    },
  }).load("services/database/records/shared/cache.ts");
  cache.invalidateAccountCache();
  assert.deepEqual(events, []);
  active = false;
  cache.invalidateAccountCache();
  assert.deepEqual(events, ["database.cache_invalidation_failed"]);
});
