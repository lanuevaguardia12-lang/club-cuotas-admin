import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const runtime = createRuntime();
const codec = runtime.load("services/database/record-codecs.ts");
const { buildPlayerSportsProfile } = runtime.load(
  "services/database/build-player-sports-profile.ts",
);

const player = { id: "ana", name: "Ana Pérez", jerseyNumber: "9", position: "Extremo" };
const empty = {
  roster: [player],
  sheetMatches: [],
  adjustedFixtureMatches: [],
  data: { matches: [] },
  accountProfiles: [],
};

test("preferred foot survives directory and partial edits, and can be cleared", () => {
  const now = "2026-10-01T12:00:00Z";
  const headers = codec.playerDirectoryHeaders;
  for (const preferredFoot of ["Derecho", "Izquierdo", "Ambos"]) {
    const saved = codec.normalizePlayerInput(
      { ...player, preferredFoot },
      new Set(),
      now,
    );
    const rows = [headers, codec.buildPlayerDirectoryWritableRow(headers, saved)];
    const [record] = codec.mapRowsToPlayerDirectoryItems(rows);
    assert.equal(record.preferredFoot, preferredFoot);
    assert.equal(codec.mapRowsToPlayers(rows)[0].preferredFoot, preferredFoot);
    const edit = (input) =>
      codec.normalizePlayerInput(input, new Set(), now, player.id, record);
    assert.equal(edit(player).preferredFoot, preferredFoot);
    assert.equal(edit({ ...player, preferredFoot: "" }).preferredFoot, "");
  }
});

test("missing sports records do not manufacture zeros or a preferred foot", () => {
  const profile = buildPlayerSportsProfile("ana", empty);
  assert.equal(profile.played, undefined);
  assert.equal(profile.mvps, undefined);
  assert.equal(profile.goals, undefined);
  assert.equal(profile.preferredFoot, undefined);
});

test("attendance streaks, closed MVP votes and club scorers use their own records", () => {
  const winner = { rank: 1, playerName: "Ana Perez", points: 2 };
  const goal = { playerName: "Perez Ana", teamName: "La Nueva Guardia" };
  const profile = buildPlayerSportsProfile("ana", {
    ...empty,
    sheetMatches: ["Ana Pérez", "Ana Pérez", "Otra", "Ana Pérez"].map((name, index) => ({
      date: "2026-10-0" + (index + 1),
      players: [name],
    })),
    data: {
      matches: [
        { votingStatus: "closed", results: [winner] },
        { votingStatus: "closed", results: [{ ...winner, points: 0 }] },
        { votingStatus: "open", results: [winner] },
      ],
    },
    adjustedFixtureMatches: [
      {
        goalEvents: [
          goal,
          goal,
          { ...goal, ownGoal: true },
          { ...goal, teamName: "Otro" },
        ],
      },
    ],
  });
  assert.equal(profile.played, 3);
  assert.equal(profile.currentStreak, 1);
  assert.equal(profile.bestStreak, 2);
  assert.equal(profile.mvps, 1);
  assert.equal(profile.goals, 2);
});
