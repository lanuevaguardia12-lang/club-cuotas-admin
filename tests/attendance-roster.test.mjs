import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const { createAttendanceRoster } = createRuntime().load(
  "services/database/matches/attendance-roster.ts",
);
const directory = {
  source: { status: "ready" },
  players: [
    { id: "a", name: "Ana Pérez", phone: "12345678", email: "ana@example.org" },
    { id: "b", name: "Bea Gómez", phone: "" },
    { id: "c", name: "Bea Gómez", phone: "" },
  ],
};
const input = {
  id: "match",
  fixtureId: "fix",
  date: "2026-10-10",
  sourceType: "league",
  rival: "Club",
  venue: "Local",
  coachAttended: true,
  playerIds: ["a"],
};

test("legacy names resolve only unique identities and preserve ambiguous rows", () => {
  const roster = createAttendanceRoster(directory);
  const match = { players: ["ana-perez", "Ana Pérez", "Bea Gomez", "Ausente"] };
  assert.deepEqual(roster.forDisplay(match).participantPlayerIds, ["a"]);
  assert.deepEqual(roster.forSave(["a"], match), [
    { playerId: "a", playerName: "Ana Pérez" },
    { playerName: "Bea Gomez" },
    { playerName: "Ausente" },
  ]);
  assert.throws(() => roster.forSave(["unknown"]), /ya no existe/);
  assert.throws(
    () => createAttendanceRoster({ source: { status: "error" }, players: [] }),
    /plantel/,
  );
});

test("a rename never duplicates attendance and a removed ID is not reassigned by name", async () => {
  const existing = {
    id: "match",
    fixtureId: "fix",
    rival: "Club",
    players: ["Old name", "Ana Pérez", "Bea Gómez"],
    participants: [
      { playerId: "a", playerName: "Old name" },
      { playerId: "deleted", playerName: "Ana Pérez" },
      { playerId: "c", playerName: "Bea Gómez" },
    ],
  };
  const reads = [],
    writes = [];
  const runtime = createRuntime({
    mocks: {
      "@/services/database/matches-store": {
        MatchesStore: class {
          async list(options) {
            reads.push(options);
            return [existing];
          }
          async save(match, participants) {
            writes.push({ match, participants });
          }
        },
      },
    },
  });
  const { upsertMatchAttendance } = runtime.load(
    "services/database/matches/upsert-match-attendance.ts",
  );
  assert.deepEqual(
    createAttendanceRoster(directory).forDisplay(existing).participantPlayerIds,
    ["a", "c"],
  );
  await upsertMatchAttendance(input, async () => directory);
  assert.deepEqual(reads, [{ includeParticipants: true, id: "match", fixtureId: "fix" }]);
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0].participants, [
    { playerId: "a", playerName: "Ana Pérez" },
    { playerId: "deleted", playerName: "Ana Pérez" },
  ]);
  assert.deepEqual(runtime.expired.sort(), [
    "club:account-profile",
    "club:account-statistics",
    "club:cash-flow",
    "club:dashboard",
    "club:fee-calculator",
    "club:player-of-match",
    "club:player-profile",
  ]);
});

test("failed saves do not invalidate attendance caches", async () => {
  const runtime = createRuntime({
    mocks: {
      "@/services/database/matches-store": {
        MatchesStore: class {
          async list() {
            return [{ id: "match", rival: "Club", players: [] }];
          }
          async save() {
            throw new Error("rollback");
          }
        },
      },
    },
  });
  const { upsertMatchAttendance } = runtime.load(
    "services/database/matches/upsert-match-attendance.ts",
  );
  await assert.rejects(
    upsertMatchAttendance(input, async () => directory),
    /rollback/,
  );
  assert.deepEqual(runtime.expired, []);
});

test("an MVP notification failure after commit is logged and views are refreshed", async () => {
  const events = [];
  const runtime = createRuntime({
    mocks: {
      "@/lib/auth/session": { getCurrentUser: async () => ({ role: "coach", id: "dt" }) },
      "@/services/data-service": {
        getDataService: () => ({
          upsertMatchAttendance: async () => {
            events.push("saved");
            return "match";
          },
        }),
      },
      "@/lib/log-server-error": { logServerError: (event) => events.push(event) },
      "@/lib/player-of-match-notifications": {
        sendOpenPlayerOfMatchNotifications: async () => {
          throw new Error("offline");
        },
      },
    },
  });
  runtime.nextCache.revalidatePath = (path) => events.push(path);
  const { saveMatchAttendance } = runtime.load(
    "app/(dashboard)/match-attendance/actions.ts",
  );
  assert.deepEqual(await saveMatchAttendance(input), { ok: true, id: "match" });
  assert.deepEqual(events.slice(0, 3), [
    "saved",
    "match.notification_failed",
    "/match-attendance",
  ]);
  assert.ok(events.includes("/fee-calculator"));
});
