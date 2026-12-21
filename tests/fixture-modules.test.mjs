import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const runtime = createRuntime();
const club = "La Nueva Guardia";
const match = {
  id: "m1",
  competitionName: "Clausura 2026",
  competitionKind: "league",
  roundDate: "15 de octubre",
  dateIso: "2026-10-15",
  time: "15:00",
  localTeam: club,
  visitorTeam: "Rival",
  status: "played",
  isClubMatch: true,
  localScore: 1,
  visitorScore: 1,
  localPenaltyScore: 4,
  visitorPenaltyScore: 3,
  goalEvents: [],
  goals: [],
};

test("el resumen y el calendario anual salen de una única lectura de liga", async () => {
  let calls = 0;
  const category = { id: "4314", name: "Primera B", tournamentId: "329" };
  const tournament = { id: "329", name: match.competitionName, categories: [category] };
  const snapshot = {
    tournaments: [tournament],
    fetchedAt: "2026-10-16",
    availableYears: [2026],
    competitions: [
      { category, tournament, rounds: [{ matches: [match] }], standings: [] },
    ],
  };
  const rt = createRuntime({
    mocks: {
      "@/lib/league/snapshot-cache": {
        readLeagueSnapshot: async () => {
          calls++;
          return snapshot;
        },
      },
    },
  });
  const { getLeagueFixtureData } = rt.load("lib/league/get-fixture.ts");
  const data = await getLeagueFixtureData({ competition: "329:4314" });
  assert.equal(data.source.status, "ready");
  assert.equal(calls, 1);
  assert.deepEqual(data.allClubMatches, data.matches);
  assert.equal(data.lastMatches[0].id, match.id);
});

test("si falta el detalle se conserva la fecha y se registra el fallo", async () => {
  const events = [];
  const rt = createRuntime({
    mocks: {
      "@/lib/league/http": {
        async fetchLeagueHtml() {
          throw new Error("sin conexión");
        },
      },
      "@/lib/log-server-error": {
        logServerError(event) {
          events.push(event);
        },
      },
    },
  });
  const { enrichFixtureRoundsWithDetails } = rt.load("lib/league/match-details.ts");
  const rounds = [{ matches: [{ ...match, detailUrl: "/detalle", goals: ["Jugador"] }] }];
  assert.deepEqual(await enrichFixtureRoundsWithDetails(rounds), rounds);
  assert.deepEqual(events, ["league.details_failed"]);
});

test("el resultado por penales coincide entre la racha y la placa desde ambos lados", () => {
  const { getTeamMatchOutcome } = runtime.load("lib/fixture/team-form.ts");
  const { getResultView, getAppTeamWonResult } = runtime.load(
    "lib/fixture-plates/result/result.ts",
  );
  for (const [team, kind, label] of [
    [club, "win", "1-1 (4-3 pen)"],
    ["Rival", "loss", "1-1 (3-4 pen)"],
  ]) {
    const outcome = getTeamMatchOutcome(match, team);
    assert.equal(outcome.kind, kind);
    assert.equal(outcome.label, label);
    assert.equal(getAppTeamWonResult(getResultView(match, team)), kind === "win");
  }
  assert.equal(getTeamMatchOutcome({ ...match, status: "pending" }, club).kind, "none");
});

test("la racha respeta la hora del partido y no incluye fechas futuras", () => {
  const { getLastPlayedMatchesForTeam } = runtime.load("lib/fixture/team-form.ts");
  const fixtures = [
    { ...match, time: "18:00" },
    match,
    { ...match, time: "09:00" },
    { ...match, time: "10:00", status: "pending" },
  ];
  const result = getLastPlayedMatchesForTeam(fixtures, club, { ...match, time: "16:00" });
  assert.deepEqual(
    result.map((item) => item.time),
    ["15:00", "09:00"],
  );
  assert.equal(fixtures[0].time, "18:00");
});

test("al cambiar de pestaña se conservan los filtros y los nombres con espacios", () => {
  const { buildFixtureHref, normalizeFixtureTab } = runtime.load(
    "lib/fixture/navigation.ts",
  );
  const link = new URL(
    buildFixtureHref(
      { selectedCompetitionKey: "329:4314", selectedYear: 2026 },
      "valla",
      ["1", "2"],
      [club, "A & B"],
    ),
    "https://club.test",
  );
  assert.deepEqual(link.searchParams.getAll("team"), [club, "A & B"]);
  assert.deepEqual(link.searchParams.getAll("round"), ["1", "2"]);
  assert.equal(link.searchParams.get("competition"), "329:4314");
  assert.equal(normalizeFixtureTab("otra"), "resumen");
});

test("convocatoria reconoce apellidos invertidos, ordena por línea y muestra faltantes", () => {
  const { parseConvocationText } = runtime.load(
    "lib/fixture-plates/convocation/roster.ts",
  );
  const data = parseConvocationText(
    "LNG vs Rival\n1. Gómez, Leo\n2. Juan Diaz\n3. Falta Uno\n4. Juan Diaz",
    [
      { id: "1", name: "Leo Gómez", jerseyNumber: "9", position: "Delantero" },
      { id: "2", name: "Juan Díaz", jerseyNumber: "1", secondPosition: "Arquero" },
    ],
  );
  assert.equal(data.total, 3);
  assert.deepEqual(
    data.matched.map((player) => player.positionAbbreviation),
    ["ARQ", "DEL"],
  );
  assert.deepEqual(data.missing, ["Falta Uno"]);
});

test("valla excluye equipos sin jugar y conserva las posiciones al compartir", () => {
  const { getLeastBeatenRows, getLeastBeatenShareRows } = runtime.load(
    "lib/fixture/rankings.ts",
  );
  const rows = getLeastBeatenRows([
    { teamName: "Libre", played: 0, goalsAgainst: 0 },
    { teamName: "Otro", played: 2, goalsAgainst: 1 },
    { teamName: club, played: 3, goalsAgainst: 1 },
  ]);
  const share = getLeastBeatenShareRows(rows);
  assert.deepEqual(
    share.map((row) => [row.primary, row.position, row.highlight]),
    [
      [club, 1, true],
      ["Otro", 2, false],
    ],
  );
});

test("las placas respetan los tamaños de historia, publicación y foto cuadrada", () => {
  const { plateSize } = runtime.load("lib/fixture-plates/dimensions.ts");
  const { getCanvasSize } = runtime.load("lib/fixture-plates/result/format.ts");
  assert.deepEqual(plateSize("post"), { width: 1080, height: 1350 });
  assert.deepEqual(plateSize("story"), { width: 1080, height: 1920 });
  assert.deepEqual(getCanvasSize("story-photo"), plateSize("story"));
  assert.deepEqual(getCanvasSize("post-photo"), { width: 1080, height: 1080 });
});
