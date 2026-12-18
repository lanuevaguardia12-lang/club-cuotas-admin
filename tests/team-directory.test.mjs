import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const run = createRuntime();
const codec = run.load("services/database/record-codecs.ts");
const { teamSchema, teamProfileSchema } = run.load("lib/teams/team-schema.ts");
const { collectTeamNames } = run.load("lib/teams/collect-team-names.ts");
const { mergeTeamProfiles } = run.load("lib/teams/merge-team-profiles.ts");
const crest = "data:image/png;base64,YQ==";
const input = {
  name: " Club Águilas ",
  shortName: "Agu",
  crestDataUrl: crest,
  crestZoom: "1.5",
  crestOffsetX: -10,
  crestOffsetY: 20,
};

test("team form and server validate the same names, images and crop boundaries", () => {
  assert.deepEqual(teamSchema.parse(input), teamProfileSchema.parse(input));
  assert.equal(teamSchema.parse(input).crestZoom, 1.5);
  assert.equal(teamSchema.parse(input).name, "Club Águilas");
  assert.ok(teamProfileSchema.safeParse({ name: "Equipo", shortName: "Eq" }).success);
  for (const change of [
    { shortName: "a" },
    { shortName: "a".repeat(51) },
    { crestDataUrl: "https://example.org" },
    { crestDataUrl: crest + "a".repeat(45000) },
    { crestOffsetX: 51 },
    { crestOffsetY: -51 },
    { crestZoom: 2.7 },
  ]) {
    for (const schema of [teamSchema, teamProfileSchema])
      assert.equal(schema.safeParse({ ...input, ...change }).success, false);
  }
});

test("the directory merges fixture and standings names without discarding custom crests", () => {
  const team = codec.normalizeTeamProfileInput(
    teamSchema.parse(input),
    "2026-10-03T00:00:00.000Z",
  );
  const names = collectTeamNames(
    {
      matches: [],
      allCompetitionMatches: [{ localTeam: "Aguilas", visitorTeam: "Norte" }],
      standings: [{ teamName: "CLUB NORTE" }, { teamName: "Sur" }],
    },
    "Club Norte",
  );
  assert.deepEqual(names, ["Aguilas", "Club Norte", "Sur"]);
  const result = mergeTeamProfiles([team], names);
  assert.equal(result.length, 3);
  assert.deepEqual(
    result.find((t) => t.id === team.id),
    { ...team, detected: true },
  );
  assert.equal(mergeTeamProfiles([team], [])[0].detected, false);
});

test("historical team columns round trip and partial edits preserve the badge", () => {
  const headers = [
    "equipo_id",
    "equipo",
    "alias",
    "logo",
    "logo_zoom",
    "logo_x",
    "logo_y",
    "modificado",
  ];
  const [team] = codec.mapRowsToTeamProfiles([
    headers,
    ["team-1", "Club Sur", "Sur", crest, "1,25", 100, -100, "2026-01-01"],
  ]);
  assert.deepEqual(codec.buildTeamProfileWritableRow(headers, team), [
    "team-1",
    "Club Sur",
    "Sur",
    crest,
    "1.25",
    "50",
    "-50",
    "2026-01-01T00:00:00.000Z",
  ]);
  const edit = codec.normalizeTeamProfileInput({ name: "Nuevo" }, "now", team.id, team);
  assert.equal(edit.crestDataUrl, crest);
  assert.equal(edit.crestZoom, 1.25);
  assert.equal(
    codec.normalizeTeamProfileInput(
      { name: "Nuevo", crestDataUrl: "" },
      "now",
      team.id,
      team,
    ).crestDataUrl,
    "",
  );
});

test("team edits require admin permission and audit failure never repeats the write", async () => {
  const user = { role: "coach", id: "coach" };
  const writes = [],
    logs = [];
  const runtime = createRuntime({
    mocks: {
      "@/lib/auth/session": { getCurrentUser: async () => user },
      "@/lib/log-server-error": { logServerError: (event) => logs.push(event) },
      "@/services/data-service": {
        getDataService: () => ({
          upsertTeamProfile: async (team) => writes.push(team),
          recordAuditEvent: async () => {
            throw new Error("offline");
          },
        }),
      },
    },
  });
  const { saveTeamProfile } = runtime.load("app/(dashboard)/teams/actions.ts");
  await assert.rejects(saveTeamProfile(input), /FORBIDDEN/);
  user.role = "admin";
  assert.deepEqual(await saveTeamProfile(input), { ok: true });
  assert.deepEqual(writes, [teamSchema.parse(input)]);
  assert.deepEqual(logs, ["team.audit_failed"]);
});
