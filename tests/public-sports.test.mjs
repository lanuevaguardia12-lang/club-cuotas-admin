import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const { publicDirectory, buildPublicSports } = createRuntime().load(
  "services/database/public-sports.ts",
);
const club = "La Nueva Guardia";
const roster = [
  {
    id: "internal",
    name: "Juan Pérez",
    role: "Defensor",
    number: "3",
    category: "Plantel",
    photo: "data:image/jpeg;base64,YQ==",
    matches: 2,
    foot: "Ambos",
    dni: "secret",
    phone: "secret",
    email: "secret",
    notes: "secret",
  },
];

test("El directorio público permite solo campos deportivos e imágenes raster", () => {
  const result = publicDirectory(
    [...roster, { ...roster[0], photo: "data:image/svg+xml;base64,YQ==" }],
    [
      {
        name: "Rival",
        short: "R",
        image: "data:image/png;base64,YQ==",
        account: "secret",
      },
      { name: "Mal", image: "https://external.invalid/secret" },
    ],
  );
  assert.deepEqual(
    Object.keys(result.players[0]).sort(),
    ["name", "role", "number", "category", "portrait", "matches", "foot"].sort(),
  );
  assert.equal(result.players[1].portrait, null);
  assert.equal(result.teams.length, 1);
  assert.doesNotMatch(JSON.stringify(result), /secret|internal/);
});

test("El fixture preserva el marcador oficial, separa los equipos y limita goles duplicados", () => {
  const base = {
    isClubMatch: true,
    localTeam: "Rival",
    visitorTeam: club,
    round: "Fecha 1",
    time: "14:00 hs",
    roundDate: "22 de agosto",
    dateIso: "2026-08-22",
    goals: [],
    goalEvents: [],
    convokedPlayerNames: ["secret"],
  };
  const data = {
    source: { fetchedAt: "2026-11-22T01:00:00Z" },
    standings: [],
    allClubMatches: [
      {
        ...base,
        id: "1",
        localScore: 1,
        visitorScore: 2,
        status: "played",
        goalEvents: [
          { playerName: "Otro", teamName: "Rival" },
          { playerName: "Perez, Juan", teamName: club },
          { playerName: "Juan Pérez", teamName: club },
        ],
      },
      { ...base, id: "2", dateIso: "2026-10-01" },
      { ...base, id: "3", involvesBye: true },
      { ...base, id: "4", isClubMatch: false },
    ],
  };
  const overrides = ["1", "2"].map((matchId) => ({
    matchId,
    dateTime: "2026-08-22T17:00",
    localScore: 0,
    visitorScore: 2,
    goalScorers: ["Juan Pérez x2"],
    updatedByName: "secret",
    convokedPlayerNames: ["secret"],
  }));
  const result = buildPublicSports(data, roster, overrides);
  assert.equal(result.matches.length, 2);
  assert.equal(result.asOf, "2026-11-21");
  assert.deepEqual(result.matches[0].score, [1, 2]);
  assert.equal(result.matches[0].scorers[0][0].name, "Otro");
  for (const match of result.matches)
    assert.deepEqual(
      match.scorers[1].map((goal) => goal.name),
      ["Juan Pérez", "Juan Pérez"],
    );
  assert.deepEqual(result.matches[1].score, [0, 2]);
  assert.doesNotMatch(JSON.stringify(result), /secret|internal|convokedPlayerNames/);
});

test("El plantel público omite los dos nombres sin cambiar los registros originales", () => {
  const records = [
    "Tomás Bentancourt",
    "Joaquin Herrera",
    "Joaquín Braga",
    "Agustín López",
  ].map((name) => ({ ...roster[0], name }));
  assert.deepEqual(
    publicDirectory(records, []).players.map((p) => p.name),
    ["Joaquín Braga", "Agustín López"],
  );
  assert.equal(records.length, 4);
});

test("El DT suma solo sus asistencias y usa la efectividad de la app, incluidos penales", () => {
  const { coachStats } = createRuntime().load(
    "services/database/records/coach/sports.ts",
  );
  const date = "2026-08-19";
  const base = {
    id: "1",
    isClubMatch: true,
    localTeam: "Regatas",
    visitorTeam: club,
    dateIso: date,
    competitionKind: "cup",
    localScore: 1,
    visitorScore: 1,
    status: "played",
    localPenaltyScore: 2,
    visitorPenaltyScore: 4,
  };
  const fixtures = [
    base,
    {
      ...base,
      id: "2",
      competitionKind: "league",
      localTeam: club,
      visitorTeam: "Sur",
      localScore: 0,
    },
    {
      ...base,
      id: "3",
      competitionKind: "league",
      localTeam: "Norte",
      localPenaltyScore: undefined,
      visitorPenaltyScore: undefined,
    },
    {
      ...base,
      id: "4",
      status: "without-result",
      localScore: undefined,
      visitorScore: undefined,
    },
    { ...base, id: "5", localTeam: "Otro" },
  ];
  const records = [
    { date: "2026-08-18", rival: "Regatas", kind: "cup" },
    { date, fixtureId: "2", rival: "Sur" },
    { date, rival: "Norte", kind: "league" },
    { date, rival: "Amistoso", kind: "friendly" },
    { date, fixtureId: "4", rival: "Regatas" },
    { date: "2025-08-19", rival: "Otro" },
    { date: "2026-12-31", rival: "Otro" },
  ];
  assert.deepEqual(coachStats(records, fixtures, 2026, "2026-12-20"), {
    year: 2026,
    directed: 5,
    played: 3,
    wins: 1,
    draws: 1,
    losses: 1,
    effectiveness: 44,
  });
  assert.equal(coachStats([], fixtures, 2026, date).effectiveness, null);
  const promotion = {
    ...base,
    categoryName: "Primera Promoción A - B",
    localPenaltyScore: undefined,
    visitorPenaltyScore: undefined,
  };
  assert.equal(
    coachStats([{ date, rival: "Regatas", kind: "league" }], [promotion], 2026, date)
      .draws,
    1,
  );
  assert.equal(
    coachStats([{ date, rival: "Otro", kind: "league" }], fixtures, 2026, date).played,
    0,
  );
});
