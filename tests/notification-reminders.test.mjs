import assert from "node:assert/strict";
import test from "node:test";
import { createRuntime } from "./runtime.mjs";

const period = "2026-10";
const actor = { id: "system" };
const cron = { actor, period, trigger: "cron" };
const match = {
  id: "m1",
  localTeam: "Club",
  visitorTeam: "Rival",
  time: "16:00",
  dateIso: "2026-10-21",
  competitionKind: "league",
  status: "pending",
};
const playerDevice = { userId: "ana", playerId: "p1", endpoint: "phone", active: true };
const coachDevice = { userId: "coach", endpoint: "tablet", active: true };

function scenario() {
  const history = [],
    pushes = [],
    removed = [],
    logs = [],
    jobs = [];
  const devices = [playerDevice, coachDevice];
  const accounts = [
    { userId: "ana", role: "player", playerId: "p1", name: "Ana" },
    { userId: "coach", role: "coach", name: "DT" },
  ];
  const voted = new Set();
  const service = {
    reads: 0,
    getAccountUsers: async () => accounts,
    getPushSubscriptions: async () => {
      service.reads++;
      return devices;
    },
    getNotifications: async () => history.slice(),
    createNotification: async (input) => {
      history.push({ ...input, createdAt: new Date(runtime.clock.now).toISOString() });
    },
    deletePushSubscription: async (...args) => removed.push(args),
    recordAuditEvent: async () => {},
    createReminderJob: async (job) => jobs.push(job),
    getFixtureMatchScheduleOverrides: async () => [],
    getPlayerOfMatchData: async (userId) => ({
      matches: [
        {
          id: "m1",
          sourceType: "league",
          date: "2026-10-18",
          rival: "Rival",
          players: [{}, {}],
          votingStatus: "open",
          votingStartsAt: "2026-10-19T12:00:00Z",
          votingEndsAt: "2026-10-20T12:00:00Z",
          userVote: voted.has(userId) ? {} : undefined,
        },
      ],
    }),
    getPlayersData: async () => ({
      players: [
        { id: "p1", name: "Ana", birthDate: "1991-10-19", status: "active" },
        { id: "p2", name: "Max", birthDate: "1991-10-19", status: "inactive" },
      ],
    }),
    getDashboardData: async () => ({
      players: ["p1", "p2", "p3", "p4"].map((id) => ({
        id,
        name: id,
        fee: "$ 800",
        status: id === "p3" ? "paid" : "pending",
      })),
    }),
    getFeeCalculatorData: async () => ({
      summary: { quotaStatus: "defined" },
      players: ["p1", "p2", "p3", "p4"].map((id) => ({
        id,
        status: id === "p4" ? "inactive" : "active",
      })),
      playerCalculations: ["p1", "p2", "p3", "p4"].map((playerId) => ({
        playerId,
        playerName: playerId,
        finalQuota: 800,
      })),
    }),
  };
  const runtime = createRuntime({
    mocks: {
      "@/lib/push": {
        sendPushNotification: async (device, payload) => {
          pushes.push({ device, payload });
          if (device.failure)
            throw Object.assign(new Error("push"), { statusCode: device.failure });
        },
        isPushConfigured: () => true,
      },
      "@/services/data-service": { getDataService: () => service },
      "@/services/auth/env-admin-user-store": { getConfiguredAuthUsers: () => [] },
      "@/lib/league-fixture": {
        APP_TEAM_NAME: "Club",
        getLeagueFixtureData: async () => ({
          allClubMatches: [
            match,
            { ...match, competitionKind: "friendly" },
            { ...match, involvesBye: true },
            { ...match, dateIso: "2026-10-20" },
          ],
        }),
        applyLeagueFixtureScheduleOverrides: (x) => x,
      },
      "@/lib/audit": { systemAuditActor: actor },
      "@/lib/log-server-error": { logServerError: (event) => logs.push(event) },
    },
  });
  return {
    ...runtime,
    service,
    history,
    pushes,
    removed,
    accounts,
    logs,
    devices,
    jobs,
    voted,
  };
}
test("MVP distingue etapas, referencias anteriores y usuarios que ya votaron", async () => {
  const s = scenario();
  s.voted.add("coach");
  s.history.push({
    referenceId: "mvp:ana:m1",
    targetUserId: "ana",
    title: "MVP",
    deliveryStatus: "sent",
    createdAt: "2026-10-19T12:15:00Z",
  });
  const send = s.load(
    "lib/player-of-match-notifications.ts",
  ).sendOpenPlayerOfMatchNotifications;
  const opening = await send({ ...cron, includeDetails: true });
  assert.equal(s.service.reads, 1);
  assert.equal(opening.skippedAlreadyNotified, 1);
  assert.equal(opening.skippedNoPendingMatches, 1);
  assert.equal(s.pushes.length, 0);
  s.clock.now = Date.parse("2026-10-20T01:00:00Z");
  assert.equal((await send(cron)).sent, 1);
  assert.equal(s.history.at(-1).referenceId, "mvp:midpoint:ana:m1");
  assert.equal((await send(cron)).sent, 0);
  s.clock.now = Date.parse("2026-10-20T11:00:00Z");
  assert.equal((await send(cron)).sent, 1);
  assert.equal(s.history.at(-1).referenceId, "mvp:closing:ana:m1");
});
test("Próximo partido respeta la fecha, evita amistosos y distingue roles sin duplicar", async () => {
  const s = scenario();
  const send = s.load(
    "lib/upcoming-match-notifications.ts",
  ).sendUpcomingMatchReminderNotifications;
  const result = await send();
  assert.equal(result.matches, 1);
  assert.equal(result.sent, 2);
  assert.deepEqual(
    s.history.map((n) => n.targetRole),
    ["player", "coach"],
  );
  assert.equal((await send()).sent, 0);
  assert.equal(
    (await send({ ignoreAlreadyNotified: true, targetPlayerId: "p1" })).sent,
    1,
  );
  assert.equal(s.history.at(-1).targetUserId, "ana");
});
test("Dispositivos repetidos, inactivos, vencidos y con fallas transitorias en una entrega parcial", async () => {
  const s = scenario();
  s.devices.push(
    playerDevice,
    { ...playerDevice, endpoint: "inactive", active: false },
    { ...playerDevice, endpoint: "expired", failure: 410 },
    { ...playerDevice, endpoint: "temporary", failure: 503 },
  );
  const send = s.load(
    "lib/upcoming-match-notifications.ts",
  ).sendUpcomingMatchReminderNotifications;
  const result = await send({ targetPlayerId: "p1" });
  assert.equal(result.sent, 1);
  assert.equal(result.failed, 2);
  assert.deepEqual(s.removed, [["expired", "ana"]]);
  assert.equal(s.history[0].deliveryStatus, "sent");
  assert.equal(s.history[0].deliveryAttempts, 3);
  assert.equal(s.history[0].status, "unread");
});
test("Un fallo del historial frena el envío automático y queda registrado", async () => {
  const s = scenario();
  s.service.getNotifications = async () => {
    throw new Error("offline");
  };
  const send = s.load(
    "lib/upcoming-match-notifications.ts",
  ).sendUpcomingMatchReminderNotifications;
  await assert.rejects(send(), /historial/);
  assert.equal(s.pushes.length, 0);
  assert.deepEqual(s.logs, ["notification.history_failed"]);
});
test("Sin dispositivo se archiva un solo intento administrativo y se puede entregar después", async () => {
  const s = scenario();
  s.devices.shift();
  const send = s.load(
    "lib/upcoming-match-notifications.ts",
  ).sendUpcomingMatchReminderNotifications;
  await send({ targetPlayerId: "p1" });
  await send({ targetPlayerId: "p1" });
  assert.equal(s.history.length, 1);
  assert.equal(s.history[0].deliveryStatus, "no_subscription");
  assert.equal(s.history[0].targetRole, "admin");
  assert.equal(s.history[0].status, "archived");
  s.devices.push(playerDevice);
  assert.equal((await send({ targetPlayerId: "p1" })).sent, 1);
});
test("Los cumpleaños excluyen inactivos y distinguen el saludo personal del aviso al equipo", async () => {
  const s = scenario();
  const send = s.load("lib/birthday-notifications.ts").sendBirthdayNotifications;
  const result = await send();
  assert.equal(result.birthdays, 1);
  assert.deepEqual(
    s.history.map((n) => n.referenceId),
    ["birthday:2026-10-19:p1:ana:self", "birthday:2026-10-19:p1:coach:team"],
  );
  assert.equal((await send()).sent, 0);
});
test("Carga de jugadores sólo avisa al DT y respeta el aviso inmediato del mismo día argentino", async () => {
  const s = scenario();
  const send = s.load(
    "lib/match-registration-notifications.ts",
  ).sendCoachMatchRegistrationNotification;
  await send({ match });
  assert.deepEqual(
    s.pushes.map((p) => p.device.userId),
    ["coach"],
  );
  assert.equal((await send({ match, notificationDate: "2026-10-19" })).sent, 0);
  assert.equal((await send({ match, notificationDate: "2026-10-20" })).sent, 1);
});
test("Cuota definida usa una consulta de dispositivos, omite pagadas e inactivos y conserva la campana", async () => {
  const s = scenario();
  const send = s.load("lib/fee-notifications.ts").sendDefinedFeeNotifications;
  const result = await send(cron);
  assert.equal(result.skippedPaid, 1);
  assert.deepEqual(
    s.history.map((n) => [n.targetPlayerId, n.deliveryStatus]),
    [
      ["p1", "sent"],
      ["p2", "no_subscription"],
    ],
  );
  assert.equal(s.service.reads, 1);
  assert.equal((await send(cron)).skippedAlreadyNotified, 2);
  assert.equal(s.service.reads, 1);
});
test("Cuota vencida respeta 72 horas, admite la referencia anterior y exige un aviso de definición", async () => {
  const s = scenario();
  s.history.push({ referenceId: "fee-defined:p1:2026-10:old" });
  const send = s.load(
    "lib/notifications/fees/send-pending.ts",
  ).sendPendingFeePushNotifications;
  const first = await send(cron);
  assert.equal(first.sent, 1);
  assert.equal(first.skippedNoDefinedNotification, 1);
  assert.equal(s.jobs.length, 1);
  s.clock.now += 72 * 3600000;
  assert.equal((await send(cron)).throttled, 1);
  s.clock.now++;
  assert.equal((await send(cron)).sent, 1);
  assert.equal((await send({ ...cron, trigger: "manual" })).sent, 1);
});

test("MVP respeta la cuenta seleccionada aunque otra use el mismo jugador", async () => {
  const s = scenario();
  s.accounts.push({ ...s.accounts[0], userId: "otra" });
  s.devices.push({ ...playerDevice, userId: "otra", endpoint: "otro" });
  const send = s.load(
    "lib/player-of-match-notifications.ts",
  ).sendOpenPlayerOfMatchNotifications;
  const result = await send({ ...cron, targetUserId: "ana" });
  assert.equal(result.sent, 1);
  assert.deepEqual(
    s.pushes.map((p) => p.device.userId),
    ["ana"],
  );
  assert.equal(s.history[0].targetUserId, "ana");
});
test("Un fallo al registrar la entrega de MVP sólo reintenta la escritura", async () => {
  const s = scenario();
  const save = s.service.createNotification;
  let attempts = 0;
  s.service.createNotification = async (notice) => {
    if (++attempts === 1) throw new Error("offline");
    await save(notice);
  };
  const send = s.load(
    "lib/player-of-match-notifications.ts",
  ).sendOpenPlayerOfMatchNotifications;
  const result = await send({ ...cron, targetUserId: "ana" });
  assert.equal(result.sent, 1);
  assert.equal(attempts, 2);
  assert.equal(s.pushes.length, 1);
  assert.equal(s.history.length, 1);
});
test("Cuota vencida rechaza cron sin credencial y POST sin rol administrador antes de enviar", async () => {
  let user = null;
  const calls = [];
  const { GET, POST } = createRuntime({
    mocks: {
      "next/server": { NextResponse: Response },
      "@/lib/auth/session": { getCurrentUser: async () => user },
      "@/lib/audit": { userToAuditActor: () => actor },
      "@/lib/notifications/fees/send-pending": {
        sendPendingFeePushNotifications: async (args) => {
          calls.push(args);
          return { sent: 0 };
        },
      },
    },
  }).load("app/api/cron/player-fee-reminders/route.ts");
  const request = new Request("http://localhost/api/cron/player-fee-reminders", {
    method: "POST",
    body: JSON.stringify({ period }),
  });
  assert.equal((await GET(new Request(request.url))).status, 401);
  assert.equal((await POST(request)).status, 401);
  user = { role: "coach" };
  assert.equal((await POST(request)).status, 403);
  assert.equal(calls.length, 0);
  user = { role: "admin" };
  assert.equal((await POST(request)).status, 200);
  assert.deepEqual(calls, [{ actor, period, trigger: "manual" }]);
});
test("Auditoría reconoce referencias de DT y distingue cuotas y avisos manuales", () => {
  const { load } = createRuntime();
  const { getAuditTypeGroup } = load("lib/notifications/audit/kind.ts");
  const { parseNotificationReference } = load("lib/notifications/audit/reference.ts");
  const notice = { referenceId: "upcoming-match-coach:dt:2026-10-21:league:rival" };
  assert.equal(getAuditTypeGroup(notice), "upcoming-match");
  assert.equal(parseNotificationReference(notice).userId, "dt");
  assert.equal(getAuditTypeGroup({ referenceId: "manual:abc:ana" }), "manual");
  assert.equal(getAuditTypeGroup({ referenceId: "fee-reminder:p1:2026-10" }), "fee");
});

test("La campana aísla avisos MVP por cuenta al consultar y marcar, y mantiene las cuotas del jugador", async () => {
  const user = {
    id: "ana",
    name: "Ana",
    username: "ana",
    role: "player",
    playerId: "p1",
  };
  const common = { targetPlayerId: "p1", status: "unread", title: "Aviso" };
  const records = [
    { ...common, id: "mine", notificationKind: "mvp", targetUserId: "ana" },
    { ...common, id: "other", notificationKind: "mvp", targetUserId: "otra" },
    { ...common, id: "fee", notificationKind: "fee-defined" },
  ];
  const read = [];
  const route = createRuntime({
    mocks: {
      "@/lib/auth/session": { getCurrentUser: async () => user },
      "@/services/data-service": {
        getDataService: () => ({
          getNotifications: async () => records,
          markNotificationsRead: async (ids) => read.push(...ids),
          recordAuditEvent: async () => {},
        }),
      },
    },
  }).load("app/api/notifications/route.ts");
  const data = await (await route.GET()).json();
  assert.deepEqual(
    data.notifications.map((n) => n.id),
    ["mine", "fee"],
  );
  const patch = (body) =>
    route.PATCH(
      new Request("https://test/api/notifications", {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    );
  assert.equal((await patch({ notificationId: "other" })).status, 404);
  assert.equal((await patch({ markAll: true })).status, 200);
  assert.deepEqual(read, ["mine", "fee"]);
});
