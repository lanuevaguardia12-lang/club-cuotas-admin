import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const run = createRuntime();
const codec = run.load("services/database/record-codecs.ts");
const { prepareVote } = run.load("services/database/player-of-match/prepare-vote.ts");
const players = ["Ana Pérez", "Bea Gómez", "Carla"].map((name, i) => ({
  id: "p" + i,
  name,
  email: "",
  phone: "",
}));
const match = {
  id: "match-1",
  legacyIds: ["old", "match-1"],
  date: "2026-10-17",
  period: "2026-10",
  loadedAt: "2026-10-17",
  players: players.map((p) => p.name),
  rival: "Club Sur",
  venue: "Local",
  coachAttended: true,
};
const vote = {
  matchId: "old",
  voterName: "Carla",
  voterUserId: "p2",
  voterRole: "player",
  firstVotePlayerName: "Ana Perez",
  secondVotePlayerName: "Bea Gómez",
};
function results(changes = {}) {
  return codec.buildPlayerOfMatchData({
    accountProfiles: [],
    matches: [match],
    players,
    currentUserId: "p0",
    status: "ready",
    cachedAt: "now",
    revalidateSeconds: 10,
    votes: [],
    voterVotes: [],
    ...changes,
  });
}

test("calendar uses Argentina midnight four days after loading and requires two participants", () => {
  const runtime = createRuntime({ now: "2026-10-21T03:00:00Z" });
  const { isPlayerOfMatchVotingOpen } = runtime.load(
    "services/database/record-codecs.ts",
  );
  assert.equal(isPlayerOfMatchVotingOpen(match), true);
  assert.equal(isPlayerOfMatchVotingOpen({ ...match, players: ["Ana"] }), false);
  runtime.clock.now++;
  assert.equal(isPlayerOfMatchVotingOpen(match), false);
  runtime.clock.now = Date.parse("2026-10-17T02:59:59Z");
  assert.equal(isPlayerOfMatchVotingOpen(match), false);
});

test("current and historical IDs share points and preserve the earliest user ballot", () => {
  const coach = { ...vote, matchId: match.id, voterRole: "coach" };
  const fan = { ...vote, matchId: "old", voterRole: "fan" };
  const { matches, rankings } = results({
    votes: [vote, coach, fan, { ...fan, matchId: "other" }],
    voterVotes: [fan, coach],
  });
  assert.equal(matches[0].totalVoters, 3);
  assert.equal(matches[0].totalVotes, 11);
  assert.equal(matches[0].userVote, fan);
  assert.deepEqual(
    matches[0].results.map((r) => [r.playerName, r.points, r.votes]),
    [
      ["Ana Pérez", 7, 3],
      ["Bea Gómez", 4, 3],
      ["Carla", 0, 0],
    ],
  );
  assert.deepEqual(rankings.mvp, []);
});

test("a tie uses first choices before alphabetical order and a scoreless match awards no podium", () => {
  const closed = { ...match, loadedAt: "2026-10-01" };
  const fan = {
    ...vote,
    voterRole: "fan",
    firstVotePlayerName: "Carla",
    secondVotePlayerName: "Ana Perez",
  };
  const { rankings, matches } = results({
    matches: [closed, { ...closed, id: "no-votes", legacyIds: [] }],
    votes: [fan],
  });
  assert.equal(rankings.mvp[0].playerName, "Carla");
  assert.equal(rankings.mvp.length, 2);
  assert.equal(codec.countPlayerOfMatchWins(players[0], matches), 0);
  assert.equal(codec.countPlayerOfMatchWins(players[2], matches), 1);
});

test("season summaries ignore future and empty fixtures, keeping current and best streaks distinct", () => {
  const dates = [
    "2026-08-10",
    "2026-08-11",
    "2026-09-01",
    "2026-09-02",
    "2026-09-03",
    "2026-09-04",
    "2026-12-03",
  ];
  const matches = dates
    .map((date, i) => ({
      ...match,
      date,
      id: "m" + i,
      players: i === 3 ? ["Carla"] : i === 4 ? [] : ["Ana Perez"],
    }))
    .reverse();
  const summary = codec.buildPlayerAttendanceSummary(players[0], matches);
  assert.equal(summary.attendedMatches, 3);
  assert.equal(summary.totalMatches, 4);
  assert.equal(summary.lastAttendanceDate, "2026-09-04");
  assert.equal(summary.currentStreak, 1);
  assert.equal(summary.bestStreak, 2);
  const current = results({ matches }).rankings.currentPlayer;
  assert.equal(current.attendanceRate, 0.75);
  assert.equal(current.bestStreak, 2);
  assert.equal(current.currentStreak, 1);
  assert.equal(current.attendanceRank, 1);
});

test("a vote uses the stable ID and rejects repeats, absent players and a player's own ballot", () => {
  const saved = prepareVote(vote, [match], []);
  assert.equal(saved.matchId, match.id);
  assert.equal(saved.firstVotePlayerName, "Ana Pérez");
  assert.throws(() => prepareVote(vote, [match], [saved]), /Ya votaste/);
  assert.throws(
    () => prepareVote({ ...vote, firstVotePlayerName: "Carla" }, [match], []),
    /vos mismo/,
  );
  assert.throws(
    () => prepareVote({ ...vote, firstVotePlayerName: "Otra" }, [match], []),
    /participaron/,
  );
  assert.throws(
    () => prepareVote({ ...vote, secondVotePlayerName: "ANA PÉREZ" }, [match], []),
    /distintos/,
  );
  assert.throws(
    () => prepareVote(vote, [{ ...match, loadedAt: "2026-09-01" }], []),
    /ya cerro/,
  );
});
