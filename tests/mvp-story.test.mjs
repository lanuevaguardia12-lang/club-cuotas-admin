import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const match = {
  id: "fixture-1",
  date: "2026-12-08",
  sourceType: "league",
  rival: "San Martín",
  totalVotes: 3,
  results: [
    { rank: 1, playerName: "Ana López", points: 2, votes: 1 },
    { rank: 2, playerName: "Inés Ocampo", points: 1, votes: 1 },
    { rank: 3, playerName: "Julieta Díaz", points: 0, votes: 0 },
  ],
};
function endpoint(role, matches = [match]) {
  const runtime = createRuntime({
    mocks: {
      "@/lib/auth/session": {
        getCurrentUser: async () => (role ? { role, id: "test" } : null),
      },
      "@/services/data-service": {
        getDataService: () => ({ getPlayerOfMatchData: async () => ({ matches }) }),
      },
    },
  });
  return runtime.load("app/api/player-of-match/ranking-story/route.ts").GET;
}
const request = new Request(
  "https://club.example/api/player-of-match/ranking-story?matchId=fixture-1",
);

test("ranking story requires an authenticated admin even for a direct request", async () => {
  assert.equal((await endpoint(null)(request)).status, 401);
  for (const role of ["coach", "player", "treasurer", "fan"])
    assert.equal((await endpoint(role)(request)).status, 403);
});
test("ranking story uses real match data and requires a podium", async () => {
  assert.equal((await endpoint("admin", [])(request)).status, 404);
  assert.equal(
    (await endpoint("admin", [{ ...match, totalVotes: 0 }])(request)).status,
    409,
  );
  const response = await endpoint("admin")(request);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.match(response.headers.get("cache-control"), /no-store/);
  const png = Buffer.from(await response.arrayBuffer());
  assert.equal(png.readUInt32BE(16), 1080);
  assert.equal(png.readUInt32BE(20), 1920);
});
test("MVP never awards a spot to a player with zero points", () => {
  const { getOrderedPodium } = createRuntime().load("lib/player-of-match/podium.ts");
  assert.deepEqual(
    getOrderedPodium([...match.results].reverse()).map((p) => p?.rank),
    [1, 2, undefined],
  );
});
test("MVP fixture shows the club first even when playing away", () => {
  const { clubScore, shortMatchDate } = createRuntime().load(
    "lib/player-of-match/match-summary.ts",
  );
  assert.equal(clubScore("La Nueva Guardia 3-1 Palermo"), "3 - 1");
  assert.equal(clubScore("Palermo 1-3 La Nueva Guardia"), "3 - 1");
  assert.equal(clubScore("Sin resultado oficial"), "");
  assert.equal(shortMatchDate("2026-12-08"), "08 dic");
});

test("MVP closing time is compact and uses Argentina time across midnight", () => {
  const { formatDateTime } = createRuntime().load("lib/player-of-match/format-match.ts");
  assert.equal(formatDateTime("2026-10-20T01:00:00Z"), "hoy a las 22:00");
  assert.equal(formatDateTime("2026-10-21T03:05:00Z"), "21/10 · 00:05");
});
