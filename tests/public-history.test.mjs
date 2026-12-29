import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const runtime = createRuntime({ now: "2026-12-20T15:00:00Z" });
const { buildPublicHistory } = runtime.load("services/database/public-history/build.ts");
const club = "La Nueva Guardia";
const goal = { playerName: "Pérez, Ana", teamName: club };
const game = {
  id: "final",
  localTeam: club,
  visitorTeam: "Rival",
  competitionKind: "cup",
  competitionName: "Clausura 2026",
  categoryName: "Promoción",
  round: "Fecha 1",
  dateIso: "2026-11-21",
  time: "15:00",
  status: "played",
  isClubMatch: true,
  localScore: 2,
  visitorScore: 0,
  goals: [],
  goalEvents: [goal, { ...goal, ownGoal: true }, goal],
  convokedPlayerNames: ["secret"],
};
const attendance = {
  id: "secret-old",
  date: game.dateIso,
  sourceType: "league",
  rival: "Rival",
  players: ["Ana Pérez", "Luis", "Max", "secret"],
  loadedAt: game.dateIso,
};
function competition(year, matches) {
  const tournament = {
    id: String(year),
    name: "Clausura " + year,
    categories: [{ name: "Promoción", id: "10" }],
  };
  return {
    tournament,
    category: tournament.categories[0],
    rounds: [{ matches }],
    standings: [
      { teamName: "Rival", played: 2, goalsAgainst: 3 },
      { teamName: club, played: 2, goalsAgainst: 1 },
      { teamName: "Sin debut", played: 0, goalsAgainst: 0, private: "secret" },
    ],
  };
}
const competitions = [
  competition(2026, [
    game,
    { ...game, id: "future", dateIso: "2027-01-01" },
    { ...game, id: "bye", involvesBye: true },
  ]),
  competition(2025, [
    { ...game, id: "old", dateIso: "2025-11-01", competitionName: "Clausura 2025" },
  ]),
];
const source = {
  snapshot: { competitions, tournaments: competitions.map((c) => c.tournament) },
  roster: [{ id: "secret", name: "Ana Pérez" }],
  edits: [],
  schedule: [],
  matches: [attendance],
  votes: [
    {
      matchId: attendance.id,
      firstVotePlayerName: "Ana Pérez",
      secondVotePlayerName: "Luis",
      voterRole: "coach",
      voterName: "secret",
    },
    {
      matchId: "fixture-final",
      firstVotePlayerName: "Max",
      secondVotePlayerName: "Ana Pérez",
      voterRole: "player",
    },
  ],
};
test("Historial por año, sin libres ni futuros, suma votos históricos y actuales sin publicar información privada", () => {
  const result = buildPublicHistory(source);
  assert.deepEqual(
    result.competitions.map((c) => [c.year, c.matches.length]),
    [
      [2026, 1],
      [2025, 1],
    ],
  );
  const current = result.competitions[0];
  assert.deepEqual(current.matches[0].podium, [
    { rank: 1, name: "Ana Pérez", points: 5 },
    { rank: 2, name: "Max", points: 2 },
    { rank: 3, name: "Luis", points: 2 },
  ]);
  assert.deepEqual(current.scorers, [{ name: "Ana Pérez", team: club, goals: 1 }]);
  assert.deepEqual(
    current.defenses.map((r) => r.team),
    [club, "Rival"],
  );
  assert.doesNotMatch(JSON.stringify(result), /secret|voter|legacy|convoked|matchId/);
});
test("La hora de Argentina conserva el día de la copa, sin duplicar encuentros ni adelantar podios abiertos", () => {
  const result = buildPublicHistory({
    ...source,
    schedule: [{ matchId: "final", dateTime: "2026-11-22T00:30:00Z", goalScorers: [] }],
    matches: [{ ...attendance, loadedAt: "2026-12-19" }],
  });
  const [match] = result.competitions[0].matches;
  assert.equal(result.competitions.length, 2);
  assert.equal(match.date, "2026-11-21");
  assert.equal(match.time, "21:30");
  assert.deepEqual(match.podium, []);
});
test("Un amistoso con el mismo rival conserva su propio podio sin mezclarlo con la liga", () => {
  const result = buildPublicHistory({
    ...source,
    matches: [{ ...attendance, sourceType: "friendly" }],
  });
  assert.equal(result.competitions[0].matches[0].podium.length, 0);
  assert.equal(result.competitions.at(-1).matches[0].podium.length, 2);
  assert.equal(result.competitions.at(-1).matches[0].score, null);
});

test("Publica posiciones y el próximo partido de cada división, separado del historial", () => {
  const next = {
    ...game,
    localScore: undefined,
    visitorScore: undefined,
    status: "pending",
    dateIso: "2026-12-22",
    visitorTeam: "Próximo",
    id: "next",
    goalEvents: [],
  };
  const round = competition(2026, [
    game,
    { ...next, id: "second", dateIso: "2026-12-23" },
    { ...next, id: "free", involvesBye: true, dateIso: "2026-12-21" },
    next,
  ]);
  round.standings[1] = {
    ...round.standings[1],
    position: 1,
    points: 6,
    goalsFor: 4,
    won: 2,
    lost: 0,
    drawn: 0,
    private: "secret",
  };
  const upcoming = competition(2027, [{ ...next, id: "new", dateIso: "2027-03-01" }]);
  const {
    competitions: [current, future],
  } = buildPublicHistory({
    ...source,
    snapshot: { ...source.snapshot, competitions: [round, upcoming] },
  });
  assert.equal(current.matches.length, 1);
  assert.equal(current.next.away, "Próximo");
  assert.equal(current.next.date, "2026-12-22");
  assert.equal(current.next.score, null);
  assert.equal(future.matches.length, 0);
  assert.equal(future.next.date, "2027-03-01");
  assert.deepEqual(current.standings[1], {
    position: 1,
    team: club,
    points: 6,
    played: 2,
    won: 2,
    lost: 0,
    drawn: 0,
    gf: 4,
    ga: 1,
  });
  assert.doesNotMatch(JSON.stringify(current), /secret|convoked|private/);
});
