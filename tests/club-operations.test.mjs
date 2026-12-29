import test from "node:test";
import assert from "node:assert/strict";
import { recordRuntime } from "./record-runtime.mjs";

const rows = {
  Jugadores: [
    ["id", "nombre", "estado"],
    ["ana", "Ana Pérez", "activo"],
    ["bea", "Bea Gómez", "activo"],
  ],
  Cuotas: [
    ["id", "jugador_id", "periodo", "monto", "estado", "fecha_pago"],
    ["a", "ana", "2026-10", 5000, "pagada", "2026-10-05"],
    ["c", "carla", "2026-09", 5000, "pendiente", ""],
  ],
};

test("el tablero comparte una sola lectura del plantel y de las cuotas entre meses", async () => {
  const { service, listsRead } = recordRuntime(rows);
  assert.deepEqual(await service.getDashboardDataForPeriods([]), []);
  assert.deepEqual(listsRead, []);
  const periods = await service.getDashboardDataForPeriods([
    "2026-10",
    "2026-09",
    "2026-10",
  ]);
  assert.deepEqual(
    periods.map((item) => item.period),
    ["2026-10", "2026-09"],
  );
  assert.ok(periods.every((item) => item.source.status === "ready"));
  for (const key of ["players", "fees", "benefits", "cash_flow"]) {
    assert.equal(listsRead.filter((kind) => kind === key).length, 1, key);
  }
});

test("la temporada toma un solo plantel y conserva perfiles con cuotas históricas", async () => {
  const { service, listsRead } = recordRuntime(rows);
  const player = await service.getPlayerProfile("ana", 2026);
  assert.equal(player.id, "ana");
  assert.equal(listsRead.filter((kind) => kind === "players").length, 1);
  const count = listsRead.length;
  const historical = await service.getPlayerProfile("carla", 2026);
  assert.equal(historical.id, "carla");
  assert.equal((await service.getPlayerProfile("bea", 2026)).id, "bea");
  assert.equal(listsRead.length, count);
});

test("la exportación de jugadores y los registros DT cargan solo los datos que utilizan", async () => {
  const { service, listsRead } = recordRuntime(rows);
  const data = await service.getExportData("players");
  assert.deepEqual(
    data.rows.map((item) => item.id),
    ["ana", "bea"],
  );
  assert.deepEqual(listsRead, ["players"]);
  listsRead.length = 0;
  assert.equal((await service.getCoachRecordsData("2026-10")).source.status, "empty");
  assert.deepEqual(listsRead.sort(), ["actuals", "costs", "matches", "players"]);
});

test("una escritura anidada invalida cada vista una sola vez al confirmar", async () => {
  const { runtime, service, records } = recordRuntime(rows);
  const { runFinanceMutation } = runtime.load("services/database/finance-mutation.ts");
  records.costs = [{ id: "c1" }];
  const result = await runFinanceMutation(async () => {
    await service.resetFeeCalculatorCosts();
    assert.deepEqual(records.costs, []);
    assert.deepEqual(runtime.expired, []);
    return "ok";
  });
  assert.equal(result, "ok");
  assert.deepEqual([...runtime.expired].sort(), [
    "club:cash-flow",
    "club:dashboard",
    "club:fee-calculator",
    "club:notifications",
    "club:player-profile",
    "club:premium",
  ]);
});

test("si falla la operación exterior se restauran los costos y la caché sigue vigente", async () => {
  const { runtime, service, records } = recordRuntime(rows);
  const { runFinanceMutation } = runtime.load("services/database/finance-mutation.ts");
  records.costs = [{ id: "c1" }];
  records.actuals = [{ id: "a1" }];
  await assert.rejects(
    runFinanceMutation(async () => {
      await service.resetFeeCalculatorCosts();
      assert.deepEqual(records.actuals, []);
      throw new Error("interrupción");
    }),
    /interrupción/,
  );
  assert.deepEqual(records.costs, [{ id: "c1" }]);
  assert.deepEqual(records.actuals, [{ id: "a1" }]);
  assert.deepEqual(runtime.expired, []);
});

const fan = {
  userId: "u1",
  username: "hincha",
  name: "Hincha",
  passwordHash: "hash-prueba",
};

test("el alta de hinchas fija el rol y nunca publica la contraseña en el directorio", async () => {
  const { service, calls } = recordRuntime();
  await service.createFanAccount({ ...fan, role: "admin", playerId: "ana" });
  const [account] = await service.getAccountUsers();
  assert.equal(account.role, "fan");
  assert.equal(account.playerId, undefined);
  assert.equal(account.hasPassword, true);
  assert.equal("passwordHash" in account, false);
  await assert.rejects(
    service.createFanAccount({ ...fan, userId: "u2", username: "HINCHA" }),
    /Ya existe/,
  );
  assert.equal(calls.writes, 1);
});

test("una consulta fallida de usuarios registra el error y evita crear una cuenta", async () => {
  const logs = [];
  const { service, failReads, calls, runtime } = recordRuntime(
    {},
    {
      "@/lib/log-server-error": { logServerError: (event) => logs.push(event) },
    },
  );
  failReads(new Error("desconexión"));
  await assert.rejects(service.createFanAccount(fan), /desconexión/);
  assert.deepEqual(logs, ["account.duplicate_check_failed"]);
  assert.equal(calls.writes, 0);
  assert.deepEqual(runtime.expired, []);
});

test("el tablero y los perfiles registran lecturas fallidas y permiten reintentar", async () => {
  const logs = [];
  const { service, failReads } = recordRuntime(rows, {
    "@/lib/log-server-error": { logServerError: (event) => logs.push(event) },
  });
  failReads(new Error("desconexión"));
  assert.equal((await service.getDashboardData("2026-10")).source.status, "error");
  assert.equal(await service.getPlayerProfile("ana", 2026), null);
  assert.deepEqual(logs, ["dashboard.read_failed", "player.season_failed"]);
  failReads(undefined);
  assert.equal((await service.getPlayerProfile("ana", 2026)).id, "ana");
});

test("editar solo el resultado conserva convocatoria y penales, y permite cargar un cero", async () => {
  const { service, records } = recordRuntime();
  records["fixture-overrides"] = [
    {
      matchId: "m1",
      convokedPlayerNames: ["Ana"],
      localScore: 1,
      visitorScore: 2,
      visitorPenaltyScore: 4,
      goalScorers: ["Ana"],
    },
  ];
  await service.updateFixtureMatchSchedule({
    matchId: "m1",
    dateTime: "2026-10-15T19:00",
    updatedByName: "DT",
    updatedByUserId: "dt",
    localScore: 0,
    goalScorers: [],
  });
  const updated = records["fixture-overrides"].at(-1);
  assert.equal(updated.localScore, 0);
  assert.equal(updated.visitorScore, 2);
  assert.equal(updated.visitorPenaltyScore, 4);
  assert.deepEqual(updated.convokedPlayerNames, ["Ana"]);
  assert.deepEqual(updated.goalScorers, []);
});
