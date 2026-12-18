import assert from "node:assert/strict";
import test from "node:test";
import { createRuntime } from "./runtime.mjs";

const runtime = createRuntime();
const { playerSchema } = runtime.load("lib/players/player-schema.ts");
const { createPlayerSearch } = runtime.load("lib/players/search-players.ts");
const { indexPlayerAccounts, withPlayerPhotos } = runtime.load(
  "lib/players/player-accounts.ts",
);
const { syncPlayerAccountPhoto } = runtime.load(
  "lib/players/sync-player-account-photo.ts",
);
const codec = runtime.load("services/database/record-codecs.ts");
const rows = runtime.load("services/database/players/player-rows.ts");
const player = codec.normalizePlayerInput(
  {
    name: "José Díaz",
    phone: "11-1234",
    jerseyNumber: "7",
    secondPosition: "Arquero",
    notes: "Capitán",
  },
  new Set(),
  "2026-03-01T12:00:00.000Z",
);
const photo = "data:image/webp;base64,YQ==";

test("directory validation trims edits and checks both positions, foot and photo", () => {
  assert.equal(
    playerSchema.parse({ ...player, id: "  abc  ", profilePhotoDataUrl: photo }).id,
    "abc",
  );
  for (const values of [
    { position: "invalid" },
    { secondPosition: "invalid" },
    { preferredFoot: "invalid" },
    { profilePhotoDataUrl: "https://example.org" },
    { profilePhotoDataUrl: photo + "a".repeat(45000) },
    { email: "bad" },
  ]) {
    assert.equal(playerSchema.safeParse({ ...player, ...values }).success, false);
  }
});

test("search ignores accents and whitespace without combining fields or matching photos", () => {
  const players = [{ ...player, profilePhotoDataUrl: photo }];
  const search = createPlayerSearch(players);
  for (const query of ["Jose diaz", "   CAPITAN ", "arquero", "11-12", "7", " "])
    assert.deepEqual(search(query), players);
  for (const query of ["diaz 11", "base64", "unknown"])
    assert.deepEqual(search(query), []);
});

test("photo lookup preserves account order, role and player photo precedence", async () => {
  const accounts = [
    { role: "admin", name: player.name, profilePhotoDataUrl: "private" },
    { role: "player", userId: "first", username: "jose_diaz" },
    { role: "player", userId: "second", name: player.name, profilePhotoDataUrl: photo },
    {
      role: "player",
      userId: "third",
      playerId: "other-id",
      profilePhotoDataUrl: "other",
    },
  ];
  assert.equal(indexPlayerAccounts(accounts)("other-id", player.name)?.userId, "first");
  assert.equal(withPlayerPhotos([player], accounts)[0].profilePhotoDataUrl, photo);
  const own = { ...player, profilePhotoDataUrl: "own" };
  assert.equal(withPlayerPhotos([own], accounts)[0], own);
  assert.equal(player.profilePhotoDataUrl, "");
  const writes = [];
  const service = {
    getAccountUsers: async () => accounts,
    updateAccountProfile: async (input) => writes.push(input),
  };
  await syncPlayerAccountPhoto(service, player.id, player.name, undefined);
  await syncPlayerAccountPhoto(service, player.id, player.name, "");
  assert.equal(writes.length, 1);
  assert.equal(writes[0].userId, "first");
  assert.equal(writes[0].profilePhotoDataUrl, "");
});

test("directory and financial imports retain distinct defaults and historical aliases", () => {
  const data = [
    [
      "Nombre y apellido",
      "nombre",
      "socio_id",
      "celular",
      "importe",
      "fecha_baja",
      "numero",
      "pie hábil",
      "created_at",
    ],
    [
      "José Díaz",
      "otro",
      "legacy",
      "12345678",
      "$ 1.234,56",
      "7/3/2026",
      "10",
      "Ambos",
      "2025-04-01",
    ],
    ["", "", "sin-nombre"],
  ];
  const directory = codec.mapRowsToPlayerDirectoryItems(data);
  assert.equal(directory.length, 1);
  const [item] = directory;
  assert.equal(item.id, "jose-diaz");
  assert.equal(item.category, "Plantel");
  assert.equal(item.phone, "12345678");
  assert.equal(item.status, "inactive");
  assert.equal(item.leftAt, "2026-03-07");
  assert.equal(item.joinedAt, "2025-04-01");
  assert.equal(item.jerseyNumber, "10");
  assert.equal(item.preferredFoot, "Ambos");
  const [financial, anonymous] = codec.mapRowsToPlayers(data);
  assert.equal(financial.id, "legacy");
  assert.equal(financial.category, "Sin categoria");
  assert.equal(financial.phone, "5491112345678");
  assert.equal(financial.monthlyFee, 1234.56);
  assert.equal(anonymous.name, "Jugador 2");
  assert.deepEqual(rows.buildPlayerDirectoryRows([item]), [
    codec.playerDirectoryHeaders,
    codec.buildPlayerDirectoryWritableRow(codec.playerDirectoryHeaders, item),
  ]);
  assert.deepEqual(
    codec.buildPlayerDirectoryWritableRow(
      ["Estado", "status", "dorsal", "unknown"],
      item,
    ),
    ["inactivo", "inactive", "10", ""],
  );
});

test("restore expires each dependent tag once, after the transaction commits", async () => {
  let saved;
  const run = createRuntime({
    mocks: {
      "@/services/database/directory-store": {
        DirectoryStore: class {
          async replacePlayers(records) {
            assert.deepEqual(run.expired, []);
            saved = records;
          }
          async deletePlayer() {
            throw new Error("rollback");
          }
        },
      },
    },
  });
  const { ClubOperations } = run.load("services/database/club-operations.ts");
  const service = new ClubOperations();
  await assert.rejects(service.deletePlayer("a"), /rollback/);
  assert.deepEqual(run.expired, []);
  await service.replacePlayers([{ name: "Uno", status: "inactive" }, { name: "Uno" }]);
  assert.deepEqual(
    saved.map((p) => [p.id, p.status]),
    [
      ["uno", "active"],
      ["uno-2", "active"],
    ],
  );
  assert.deepEqual(run.expired.sort(), [
    "club:cash-flow",
    "club:dashboard",
    "club:fee-calculator",
    "club:player-profile",
    "club:players",
  ]);
});

test("directory reads report errors without confusing failures with an empty roster", async () => {
  const logs = [];
  const run = createRuntime({
    mocks: { "@/lib/log-server-error": { logServerError: (event) => logs.push(event) } },
  });
  const { getPlayersData } = run.load("services/database/players/get-players-data.ts");
  assert.equal((await getPlayersData(async () => [])).source.status, "empty");
  assert.equal(
    (await getPlayersData(async () => rows.buildPlayerDirectoryRows([player]))).source
      .status,
    "ready",
  );
  const result = await getPlayersData(async () => {
    throw new Error("offline");
  });
  assert.equal(result.source.status, "error");
  assert.deepEqual(logs, ["player.directory_read_failed"]);
});

test("only authorized users reach roster writes, and audit errors do not retry a save", async () => {
  const writes = [];
  const logs = [];
  const user = { id: "user", name: "User", role: "player" };
  const run = createRuntime({
    mocks: {
      "@/lib/auth/session": { getCurrentUser: async () => user },
      "@/lib/log-server-error": { logServerError: (event) => logs.push(event) },
      "@/services/data-service": {
        getDataService: () => ({
          upsertPlayer: async (data) => writes.push(data),
          recordAuditEvent: async () => {
            throw new Error("unavailable");
          },
        }),
      },
    },
  });
  const actions = run.load("app/(dashboard)/players/actions.ts");
  await assert.rejects(actions.savePlayer({ name: "Ana" }), /FORBIDDEN/);
  await assert.rejects(actions.deletePlayer("ana"), /FORBIDDEN/);
  await assert.rejects(actions.restoreDefaultRoster(), /FORBIDDEN/);
  user.role = "admin";
  await assert.rejects(actions.savePlayer({ name: "Ana", position: "invalid" }));
  assert.deepEqual(writes, []);
  assert.deepEqual(await actions.savePlayer({ name: " Ana " }), { ok: true });
  assert.equal(writes.length, 1);
  assert.equal(writes[0].name, "Ana");
  assert.deepEqual(logs, ["player.audit_failed"]);
});
