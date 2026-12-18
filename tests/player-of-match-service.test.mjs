import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const match = {
  id: "m1",
  players: ["Ana", "Bea", "Carla"],
  date: "2026-10-18",
  loadedAt: "2026-10-18",
  rival: "Sur",
  venue: "Local",
  period: "2026-10",
  sourceType: "friendly",
};
const input = {
  matchId: "m1",
  firstVotePlayerName: "Ana",
  secondVotePlayerName: "Bea",
  voterRole: "player",
  voterName: "Carla",
  voterUserId: "carla",
};
function setup(code) {
  const logs = [],
    writes = [],
    reads = [];
  const runtime = createRuntime({
    mocks: {
      "@/lib/log-server-error": { logServerError: (event) => logs.push(event) },
      "@/lib/league-fixture": { getLeagueClubMatchesForYear: async () => [] },
      "@/services/database/app-record-store": {
        AppRecordStore: class {
          async list(kind) {
            return writes.filter((w) => w.kind === kind).map((w) => w.record);
          }
          async insert(kind, id, record) {
            if (code) throw Object.assign(new Error("private"), { code });
            writes.push({ kind, id, record });
          }
          async save(kind, id, record) {
            writes.push({ kind, id, record });
          }
        },
      },
      "@/services/database/matches-store": {
        MatchesStore: class {
          async list() {
            return [match];
          }
        },
      },
      "@/services/database/directory-store": {
        DirectoryStore: class {
          async list(kind) {
            reads.push(kind);
            return kind === "players"
              ? match.players.map((name) => ({
                  name,
                  id: name.toLowerCase(),
                  status: "active",
                }))
              : [];
          }
        },
      },
    },
  });
  const { ClubOperations } = runtime.load("services/database/club-operations.ts");
  return { logs, writes, reads, service: new ClubOperations(), runtime };
}

test("the service persists a ballot once, skips accounts on write and shows the user vote on read", async () => {
  const { service, writes, reads, runtime } = setup();
  await service.submitPlayerOfMatchVote(input);
  assert.deepEqual(reads, ["players"]);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].id, "m1:carla");
  assert.deepEqual(runtime.expired, ["club:player-of-match", "club:account-statistics"]);
  await assert.rejects(service.submitPlayerOfMatchVote(input), /Ya votaste/);
  assert.equal(writes.length, 1);
  const data = await service.getPlayerOfMatchData("carla");
  assert.equal(data.matches[0].userVote.id, "m1:carla");
  assert.equal(data.matches[0].totalVotes, 3);
  assert.equal(data.rankings.currentPlayer.currentStreak, 1);
});

test("a duplicate key differs from a storage outage and failed inserts never expire caches", async () => {
  for (const code of ["23505", "08006"]) {
    const { service, logs, runtime } = setup(code);
    await assert.rejects(
      service.submitPlayerOfMatchVote(input),
      code === "23505" ? /Ya registraste/ : /Volvé a intentarlo/,
    );
    assert.deepEqual(runtime.expired, []);
    assert.deepEqual(logs, code === "23505" ? [] : ["mvp.vote_write_failed"]);
  }
});

test("friendly edits require two distinct names and preserve editor metadata", async () => {
  const { service, writes } = setup();
  const edit = {
    matchId: "m1",
    date: match.date,
    rival: " Norte ",
    sourceType: "friendly",
    updatedByUserId: "admin",
    updatedByName: "Admin",
  };
  await assert.rejects(
    service.updatePlayerOfMatchMatch({ ...edit, players: ["Ana", "ANA"] }),
    /dos jugadores/,
  );
  await assert.rejects(
    service.updatePlayerOfMatchMatch({
      ...edit,
      sourceType: "league",
      players: match.players,
    }),
    /amistosos/,
  );
  await service.updatePlayerOfMatchMatch({ ...edit, players: match.players });
  assert.equal(writes.length, 1);
  assert.equal(writes[0].record.rival, "Norte");
  assert.equal(writes[0].record.updatedByUserId, "admin");
});
