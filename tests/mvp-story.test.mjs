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

test("the MVP story reserves the header for the rival even with a tight crop", () => {
  const runtime = createRuntime();
  const { drawPortrait } = runtime.load("lib/player-of-match/story/draw-avatar.ts");
  const { FIXTURE_BASELINE } = runtime.load("lib/player-of-match/story/dimensions.ts");
  const starts = [];
  const ctx = {
    drawImage: (_image, _x, y) => starts.push(y),
    save() {},
    restore() {},
    beginPath() {},
    clip() {},
    fill() {},
    stroke() {},
    arc: (_x, y, radius) => starts.push(y - radius),
    fillText() {},
  };
  for (const featured of [true, false]) {
    for (const [width, height] of [
      [445, 512],
      [800, 1210],
      [512, 512],
    ]) {
      drawPortrait(
        ctx,
        "Jugador de prueba",
        { src: "data:image/webp;base64,", width, height },
        540,
        featured,
      );
    }
    drawPortrait(ctx, "Jugador de prueba", undefined, 540, featured);
  }
  assert.equal(starts.length, 8);
  assert.ok(Math.min(...starts) >= FIXTURE_BASELINE + 50);
});

test("a new upload or removed photo supersedes the legacy club portrait", () => {
  const runtime = createRuntime();
  const { sportsPortrait, bundledPortrait } = runtime.load(
    "lib/players/sports-portrait.ts",
  );
  for (const value of ["", "data:image/webp;base64,AAA", "data:image/jpeg;base64,AQID"]) {
    assert.equal(sportsPortrait("roman-cetrangolo", value), value);
  }
  assert.equal(
    bundledPortrait("/brand/plantel/roman-cetrangolo.png"),
    "/brand/plantel/roman-cetrangolo.png",
  );
  assert.equal(bundledPortrait("/brand/plantel/../../private"), undefined);
  assert.equal(bundledPortrait("https://example.com/photo"), undefined);
});
test("the podium and player profile share the same club portrait for a legacy avatar", async () => {
  const runtime = createRuntime({
    mocks: {
      "node:crypto": {
        createHash: () => ({
          update: () => ({
            digest: () =>
              "da2994d6a026aeae326d989efe6bdbac1c4a0d8e5907035fde70967c8a7513fd",
          }),
        }),
      },
    },
  });
  const { buildPlayerPhotoMap } = runtime.load(
    "services/database/player-of-match/player-photos.ts",
  );
  const player = {
    id: "roman-cetrangolo",
    name: "Roman Cetrangolo",
    profilePhotoDataUrl: "data:image/jpeg;base64,AA==",
  };
  const map = buildPlayerPhotoMap([player.name], [], [player]);
  const photo = map.get("roman cetrangolo");
  assert.equal(photo, "/brand/plantel/roman-cetrangolo.png");
  const { buildPlayerSportsProfile } = runtime.load(
    "services/database/build-player-sports-profile.ts",
  );
  const profile = buildPlayerSportsProfile(player.id, {
    roster: [player],
    sheetMatches: [],
    adjustedFixtureMatches: [],
    accountProfiles: [],
    data: { matches: [] },
  });
  assert.equal(profile.photo, photo);
  const { formatMatches } = runtime.load(
    "services/database/player-of-match/format-matches.ts",
  );
  const [card] = formatMatches(
    [{ ...match, players: [player.name, "Ana"], loadedAt: match.date }],
    [
      {
        matchId: match.id,
        firstVotePlayerName: player.name,
        secondVotePlayerName: "Ana",
      },
    ],
    [],
    map,
  );
  assert.equal(
    card.results.find((row) => row.playerName === player.name).photoDataUrl,
    photo,
  );
});
